import { useAccountText } from "@/locales/account";
import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
    const msg = useAccountText();
    return (
        <Loader2Icon
            role="status"
            aria-label={msg("Loading")}
            className={cn("size-4 animate-spin", className)}
            {...props}
        />
    );
}

export { Spinner };
