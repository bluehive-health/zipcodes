// PostalPro publishes an HTML download page instead of a fixed workbook URL.
import { readFileSync } from 'node:fs';

const html = readFileSync(process.argv[2], 'utf8');
const link = html.match(/\bhref=["'](?:https:\/\/postalpro\.usps\.com)?(\/mnt\/glusterfs\/\d{4}-(?:0[1-9]|1[0-2])\/zip_locale_detail\.xlsx?)["']/i);
if (!link) throw new Error('No dated ZIP Locale Detail download link on PostalPro');
process.stdout.write(link[1]);
