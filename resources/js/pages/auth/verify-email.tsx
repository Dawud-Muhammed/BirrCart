import { useAccountText } from '@/locales/account';
// Components
import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const msg = useAccountText();
    return (
        <>
            <Head title={msg("Email verification")} />

            {status === 'verification-link-sent' && (
                <div role="status" className="mb-4 text-center text-sm font-medium bc-success-message">{msg("A new verification link has been sent to the email address you provided during registration.")}</div>
            )}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}{msg("Resend verification email")}</Button>

                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >{msg("Log out")}</TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Email verification',
    description:
        'Please verify your email address by clicking on the link we just emailed to you.',
};
