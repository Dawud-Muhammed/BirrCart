import { useAccountText } from "@/locales/account";
import { Form } from "@inertiajs/react";
import { useRef } from "react";
import ProfileController from "@/actions/App/Http/Controllers/Settings/ProfileController";
import Heading from "@/components/heading";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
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
import { Label } from "@/components/ui/label";

export default function DeleteUser() {
    const msg = useAccountText();
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title={msg("Delete account")}
                description={msg("Close your login and remove your profile details")}
            />
            <div className="bc-danger-notice space-y-4">
                <div className="space-y-0.5">
                    <p className="font-medium">{msg("Warning")}</p>
                    <p className="text-sm">
                        {msg("Please proceed with caution, this cannot be undone.")}
                    </p>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="destructive" data-test="delete-user-button">
                            {msg("Delete account")}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogTitle>
                            {msg("Are you sure you want to delete your account?")}
                        </DialogTitle>
                        <DialogDescription>
                            {msg(
                                "Closing your account removes your profile and download access. The store keeps order and payment records for fulfillment and accounting. Enter your password to confirm.",
                            )}
                        </DialogDescription>

                        <Form
                            {...ProfileController.destroy.form()}
                            options={{
                                preserveScroll: true,
                            }}
                            onError={() => passwordInput.current?.focus()}
                            resetOnSuccess
                            className="space-y-6"
                        >
                            {({ resetAndClearErrors, processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password" className="sr-only">
                                            {msg("Password")}
                                        </Label>

                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            aria-invalid={!!errors.password}
                                            aria-describedby={
                                                errors.password
                                                    ? "delete-user-password-error"
                                                    : undefined
                                            }
                                            ref={passwordInput}
                                            placeholder={msg("Password")}
                                            autoComplete="current-password"
                                        />

                                        <InputError
                                            id="delete-user-password-error"
                                            message={errors.password}
                                        />
                                    </div>

                                    <DialogFooter className="gap-2">
                                        <DialogClose asChild>
                                            <Button
                                                variant="secondary"
                                                onClick={() => resetAndClearErrors()}
                                            >
                                                {msg("Cancel")}
                                            </Button>
                                        </DialogClose>

                                        <Button variant="destructive" disabled={processing} asChild>
                                            <button
                                                type="submit"
                                                data-test="confirm-delete-user-button"
                                            >
                                                {msg("Delete account")}
                                            </button>
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
