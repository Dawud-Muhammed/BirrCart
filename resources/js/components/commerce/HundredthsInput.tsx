import { useState } from "react";

interface Props {
    name: string;
    initial?: number | null;
    required?: boolean;
}

// Owners enter birr or percentages. Existing requests accept santim or basis points.
export function HundredthsInput({ name, initial, required }: Props) {
    const [display, setDisplay] = useState(initial == null ? "" : (initial / 100).toFixed(2));
    const [whole, fraction = ""] = display.split(".");
    const integer = display ? (whole + fraction.padEnd(2, "0")).replace(/^0+(?=\d)/, "") : "";
    return (
        <>
            <input
                type="text"
                inputMode="decimal"
                pattern="[0-9]+([.][0-9]{1,2})?"
                placeholder="0.00"
                required={required}
                value={display}
                onChange={(event) => setDisplay(event.currentTarget.value)}
            />
            <input type="hidden" name={name} value={integer} />
        </>
    );
}
