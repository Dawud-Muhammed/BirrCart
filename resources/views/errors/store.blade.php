@php
    $preference = request()->cookie('birrcart_language', app()->getLocale());
    $language = $preference === 'am' ? 'am' : 'en';
    $appearance = request()->cookie('appearance');
    $theme = in_array($appearance, ['light', 'dark'], true) ? $appearance : 'system';
    try {
        $storeCss = Illuminate\Support\Facades\Vite::asset('resources/css/app.css');
    } catch (Illuminate\Foundation\ViteException $e) {
        $storeCss = null;
    }
@endphp
<!doctype html>
<html lang="{{ $language }}" data-appearance="{{ $theme }}" @class(['dark' => $theme === 'dark'])>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>{{ $language === 'am' ? $am : $en }} | BirrCart</title>
    <script>
        (() => {
            const root = document.documentElement;
            let appearance = @js($theme);
            try {
                appearance = localStorage.getItem('appearance') || appearance;
            } catch {}
            root.classList.toggle('dark', appearance === 'dark' || (appearance !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
        })();
    </script>
    <style>
        html[lang="en"] [lang="am"], html[lang="am"] [lang="en"] { display: none; }
    </style>
    @if($storeCss)
        <link rel="stylesheet" href="{{ $storeCss }}">
    @else
        <style>
            :root{font:100%/1.6 system-ui,sans-serif;color-scheme:light}
            .dark{color-scheme:dark}body{margin:0 auto;max-width:60rem;padding:1rem 1.5rem}
            main{padding-block:4rem}a{display:inline-flex;align-items:center;min-height:44px}h1{line-height:1.2}
            @media (prefers-color-scheme:dark){:root[data-appearance="system"]{color-scheme:dark}}
        </style>
    @endif
</head>
<body class="bc-store bc-error-page">
    <header class="bc-masthead">
        <div class="bc-error-bar"></div>
        <div class="bc-wrap bc-error-brand">
            <a href="/" class="bc-brand"><span class="bc-logomark">ብር</span> <span>BirrCart</span></a>
        </div>
    </header>
    <main class="bc-wrap bc-error-body">
        <h1><span lang="en">{{ $en }}</span><span lang="am">{{ $am }}</span></h1>
        <p><span lang="en">{{ $hint }}</span><span lang="am">{{ $hintAm }}</span></p>
        <a href="/" class="bc-button"><span lang="en">Return to the store</span><span lang="am">ወደ መነሻ ይመለሱ</span></a>
    </main>
</body>
</html>
