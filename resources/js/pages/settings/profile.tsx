import { useAccountText } from '@/locales/account';
import { Form, Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';

type PageProps = {
    auth: Auth;
};

export default function Profile(
    {
        mustVerifyEmail,
        status,
    }: {
        mustVerifyEmail: boolean;
        status?: string;
    },
) {
    const msg = useAccountText();
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title={msg("Profile settings")} />

            <h1 className="bc-settings-title">{msg("Profile settings")}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={msg("Profile")}
                    description={msg("Update your name and email address")}
                />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">{msg("Name")}</Label>

                                <Input
                                    id="name"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    aria-invalid={!!errors.name}
                                    aria-describedby={errors.name ? "profile-name-error" : undefined}
                                    required
                                    autoComplete="name"
                                    placeholder={msg("Full name")}
                                />

                                <InputError
                                    className="mt-2"
                                    id="profile-name-error" message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">{msg("Email address")}</Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={errors.email ? "profile-email-error" : undefined}
                                    required
                                    autoComplete="username"
                                    placeholder={msg("Email address")}
                                />

                                <InputError
                                    className="mt-2"
                                    id="profile-email-error" message={errors.email}
                                />
                            </div>

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div>
                                        <p className="-mt-4 text-sm text-muted-foreground">{msg("Your email address is unverified.")}{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="text-foreground underline decoration-muted-foreground underline-offset-4 transition-colors hover:decoration-current"
                                            >{msg("Click here to re-send the verification email.")}</Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <div role="status" className="mt-2 text-sm font-medium bc-success-message">{msg("A new verification link has been sent to your email address.")}</div>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >{msg("Save")}</Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
