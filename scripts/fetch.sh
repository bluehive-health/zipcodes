#!/bin/bash
# Fetch the published USPS workbook, or select a dated release with USPS_RELEASE=YYYY-MM.
set -euo pipefail
cd "$(dirname "$0")"
work_dir=$(mktemp -d)
trap 'rm -rf "$work_dir"' EXIT
fetch() { curl --fail --silent --show-error --location --retry 3 --max-time 180 "$@"; }

if [[ -n "${USPS_RELEASE:-}" ]]; then
    [[ "$USPS_RELEASE" =~ ^[0-9]{4}-(0[1-9]|1[0-2])$ ]] || { echo 'Expected USPS_RELEASE=YYYY-MM' >&2; exit 1; }
    base="https://postalpro.usps.com/mnt/glusterfs/$USPS_RELEASE"
    workbook="$base/Zip_Locale_Detail.xlsx"
    if ! fetch -o "$work_dir/ZIP_Locale_Detail.xlsx" "$workbook"; then
        rm -f "$work_dir/ZIP_Locale_Detail.xlsx"
        workbook="$base/ZIP_Locale_Detail.xls"
        fetch -o "$work_dir/ZIP_Locale_Detail.xls" "$workbook"
    fi
else
    fetch -o "$work_dir/postalpro.html" https://postalpro.usps.com/ZIP_Locale_Detail
    # PostalPro's download link includes the dated directory and exact case of the filename.
    workbook_path=$(node ./usps-workbook.mjs "$work_dir/postalpro.html")
    USPS_RELEASE=$(basename "$(dirname "$workbook_path")")
    workbook="https://postalpro.usps.com$workbook_path"
    extension=$(echo "${workbook##*.}" | tr '[:upper:]' '[:lower:]')
    fetch -o "$work_dir/ZIP_Locale_Detail.$extension" "$workbook"
fi
echo "Using USPS source $workbook"

for country in US GU VI PR AS MP PW FM; do
    echo "Fetching GeoNames $country"
    fetch -o "$work_dir/$country.zip" "https://download.geonames.org/export/zip/$country.zip"
    unzip -oq "$work_dir/$country.zip" "$country.txt" -d "$work_dir"
done

node ./update-data.mjs "$work_dir" "$work_dir/candidate.tsv"
node ./record-data-refresh.mjs "$work_dir/candidate.tsv" "$USPS_RELEASE" "$workbook"
node ./generate-data.mjs
echo "Review the dataset and its changelog, then run npm test."
