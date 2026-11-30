import { Head, Link, usePage } from '@inertiajs/react';

export default function Dashboard() {
    const { auth } = usePage().props;
    return <><Head title="Your account" /><h1 className="mb-3 text-3xl font-semibold">{auth.user.name}</h1><Link href="/settings/profile" className="underline">Manage profile</Link></>;
}
