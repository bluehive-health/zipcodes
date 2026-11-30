import type { ReactNode } from 'react';

interface SectionProps {
    id: string;
    title: string;
    intro?: string;
    children: ReactNode;
}

/** A page section with a linkable heading. */
export function Section({ id, title, intro, children }: SectionProps) {
    return (
        <section id={id} aria-labelledby={`${id}-title`} className="border-border border-b">
            <div className="landing-width py-12 sm:py-16">
                <h2 id={`${id}-title`} className="section-title">
                    {title}
                </h2>
                {intro ? <p className="text-muted-foreground mt-3 max-w-3xl text-lg text-pretty">{intro}</p> : null}
                <div className="mt-8">{children}</div>
            </div>
        </section>
    );
}
