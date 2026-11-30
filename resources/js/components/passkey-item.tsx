import AlertError from "@/components/alert-error";
import { useAccountText } from "@/locales/account";
import { KeyRound, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import type { Passkey } from "@/types/auth";

type Props = {
    passkey: Passkey;
    onDelete: (
        id: number,
        onError: (errors: Record<string, string>) => void,
        onFinish: () => void,
    ) => void;
};

export default function PasskeyItem({ passkey, onDelete }: Props) {
    const msg = useAccountText();
    const [isDeleting, setIsDeleting] = useState(false);

    const [deleteErrors, setDeleteErrors] = useState<string[]>([]);
    const handleDelete = () => {
        setDeleteErrors([]);
        setIsDeleting(true);
        onDelete(
            passkey.id,
            (errors) => setDeleteErrors(Object.values(errors)),
            () => setIsDeleting(false),
        );
    };

    return (
        <div className="flex items-center justify-between border-b p-4 last:border-b-0">
            <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                    <KeyRound className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                        <p className="font-medium tracking-tight">{passkey.name}</p>
                        {passkey.authenticator && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium tracking-wide text-muted-foreground uppercase ring-1 ring-border ring-inset">
                                {passkey.authenticator}
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {msg("Added")} {passkey.created_at_diff}
                        {passkey.last_used_at_diff && (
                            <>
                                <span className="mx-1 text-muted-foreground/50">/</span>
                                {msg("Last used")} {passkey.last_used_at_diff}
                            </>
                        )}
                    </p>
                </div>
            </div>

            <Dialog
                onOpenChange={(open) => {
                    if (!open) setDeleteErrors([]);
                }}
            >
                <DialogTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">{msg("Remove")}</span>
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>{msg("Remove passkey")}</DialogTitle>
                    <DialogDescription>
                        {msg(
                            'Are you sure you want to remove the ":name" passkey? You will no longer be able to use it to sign in.',
                        ).replace(":name", () => passkey.name)}
                    </DialogDescription>
                    {deleteErrors.length > 0 && <AlertError errors={deleteErrors} />}
                    <DialogFooter className="gap-2">
                        <DialogClose asChild>
                            <Button variant="secondary">{msg("Cancel")}</Button>
                        </DialogClose>
                        <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                            {msg(isDeleting ? "Removing..." : "Remove passkey")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
