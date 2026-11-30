import { useAccountText } from "@/locales/account";
import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AlertError({ errors, title }: { errors: string[]; title?: string }) {
    const msg = useAccountText();
    return (
        <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>{msg(title || "Something went wrong.")}</AlertTitle>
            <AlertDescription>
                <ul className="list-inside list-disc text-sm">
                    {Array.from(new Set(errors)).map((error, index) => (
                        <li key={index}>{msg(error)}</li>
                    ))}
                </ul>
            </AlertDescription>
        </Alert>
    );
}
