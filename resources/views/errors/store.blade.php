<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>{{ $code }} · BirrCart</title>
<style>
:root{color-scheme:light dark;font:110%/1.55 system-ui,sans-serif;background:#faf7ee;color:#192e24}
body{max-width:38rem;margin:clamp(2rem,12vh,9rem) auto;padding:1.5rem}strong{font-size:1.4rem}h1{font-family:Georgia,serif;font-size:clamp(2rem,6vw,3.75rem);line-height:1.15}a{color:inherit;text-underline-offset:.22em}a:focus-visible{outline:3px solid #ad7d12;outline-offset:4px}
@media(prefers-color-scheme:dark){:root{background:#13271e;color:#f5efdf}}
</style></head>
<body><strong>ብር Cart</strong><main><p>{{ $code }}</p><h1>{{ app()->getLocale() === 'am' ? $am : $en }}</h1>
<p>{{ app()->getLocale() === 'am' ? $hintAm : $hint }}</p>
<a href="/">{{ app()->getLocale() === 'am' ? 'ወደ መነሻ ይመለሱ' : 'Return to the store' }}</a></main></body></html>
