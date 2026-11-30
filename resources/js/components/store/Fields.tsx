import type { ReactNode } from "react";

export function FormField({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <label className="bc-form-field">
            <span>{label}</span>
            {children}
        </label>
    );
}

export function Table({
    caption,
    headings,
    rows,
}: {
    caption: string;
    headings: readonly string[];
    rows: { key: string; heading: ReactNode; cells: readonly ReactNode[] }[];
}) {
    return (
        <table className="bc-report-table">
            <caption>{caption}</caption>
            <thead>
                <tr>
                    {headings.map((heading) => (
                        <th key={heading} scope="col">
                            {heading}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.key}>
                        <th scope="row">{row.heading}</th>
                        {row.cells.map((value, index) => (
                            <td key={headings[index + 1]}>{value}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
