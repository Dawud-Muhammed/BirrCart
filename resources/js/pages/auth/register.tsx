import { useAccountText } from '@/locales/account';
import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    const msg = useAccountText();
    return (
        <>
            <Head title={msg("Register")} />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="name">{msg("Name")}</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    aria-invalid={!!errors.name}
                                    aria-describedby={errors.name ? "register-name-error" : undefined}
                                    placeholder={msg("Full name")}
                                />
                                <InputError
                                    id="register-name-error" message={errors.name}
                                    className="mt-2"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">{msg("Email address")}</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={errors.email ? "register-email-error" : undefined}
                                    placeholder="email@example.com"
                                />
                                <InputError id="register-email-error" message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">{msg("Password")}</Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
                                    name="password"
                                    aria-invalid={!!errors.password}
                                    aria-describedby={errors.password ? "register-password-error" : undefined}
                                    placeholder={msg("Password")}
                                    passwordrules={passwordRules}
                                />
                                <InputError id="register-password-error" message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">{msg("Confirm password")}</Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    aria-invalid={!!errors.password_confirmation}
                                    aria-describedby={errors.password_confirmation ? "register-password_confirmation-error" : undefined}
                                    placeholder={msg("Confirm password")}
                                    passwordrules={passwordRules}
                                />
                                <InputError
                                    id="register-password_confirmation-error" message={errors.password_confirmation}
                                />
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 w-full"
                                tabIndex={5}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}{msg("Create account")}</Button>
                        </div>

                        <div className="text-center text-sm text-muted-foreground">{msg("Already have an account?")}{' '}
                            <TextLink href={login()} tabIndex={6}>{msg("Log in")}</TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
