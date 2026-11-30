import { useAccountText } from '@/locales/account';
import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const msg = useAccountText();
    return (
        <>
            <Head title={msg("Reset password")} />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">{msg("Email")}</Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                aria-invalid={!!errors.email}
                                aria-describedby={errors.email ? "reset-password-email-error" : undefined}
                                autoComplete="email"
                                value={email}
                                className="mt-1 block w-full"
                                readOnly
                            />
                            <InputError
                                id="reset-password-email-error" message={errors.email}
                                className="mt-2"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">{msg("Password")}</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                aria-invalid={!!errors.password}
                                aria-describedby={errors.password ? "reset-password-password-error" : undefined}
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                autoFocus
                                placeholder={msg("Password")}
                                passwordrules={passwordRules}
                            />
                            <InputError id="reset-password-password-error" message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">{msg("Confirm password")}</Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                aria-invalid={!!errors.password_confirmation}
                                aria-describedby={errors.password_confirmation ? "reset-password-password_confirmation-error" : undefined}
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                placeholder={msg("Confirm password")}
                                passwordrules={passwordRules}
                            />
                            <InputError
                                id="reset-password-password_confirmation-error" message={errors.password_confirmation}
                                className="mt-2"
                            />
                        </div>

                        <Button
                            type="submit"
                            className="mt-4 w-full"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing && <Spinner />}{msg("Reset password")}</Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Reset password',
    description: 'Please enter your new password below',
};
