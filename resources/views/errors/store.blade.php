@php
    $language = App\Storefront\StoreLanguage::errorChoice(request()) ?? App\Storefront\StoreLanguage::preferred(request());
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
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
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
        html[lang="en"] .bc-error-body [lang="am"], html[lang="am"] .bc-error-body [lang="en"],
        html[lang="en"] [data-switch-language="en"], html[lang="am"] [data-switch-language="am"] { display: none; }
        .bc-error-brand { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
        .bc-error-language :is(button,a) { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; font: inherit; text-decoration: underline; }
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
            <a href="/" class="bc-brand"><img class="bc-logo-horizontal" src="/brand/birrcart-horizontal.png" width="142" height="36" alt="BirrCart"></a>
            <div class="bc-error-language">
                @foreach (['en' => 'English', 'am' => 'አማርኛ'] as $code => $autonym)
                    @if (request()->isMethod('GET'))
                        <a data-switch-language="{{ $code }}" lang="{{ $code }}" hreflang="{{ $code }}" rel="nofollow"
                            href="?{{ http_build_query(array_merge(request()->query(), ['view_language' => $code])) }}">{{ $autonym }}</a>
                    @else
                        <form data-switch-language="{{ $code }}" method="post" action="/language/{{ $code }}">
                            @csrf
                            <input type="hidden" name="return_to" value="/">
                            <button type="submit" lang="{{ $code }}">{{ $autonym }}</button>
                        </form>
                    @endif
                @endforeach
            </div>
        </div>
    </header>
    <main class="bc-wrap bc-error-body">
        <h1><span lang="en">{{ $en }}</span><span lang="am">{{ $am }}</span></h1>
        <p><span lang="en">{{ $hint }}</span><span lang="am">{{ $hintAm }}</span></p>
        <a href="/" class="bc-button"><span lang="en">Return to the store</span><span lang="am">ወደ መነሻ ይመለሱ</span></a>
    </main>
    <script>
        (() => {
            const choices = document.querySelector('.bc-error-language');
            const switchLanguage = (event) => {
                const choice = event.target.closest('[data-switch-language]');
                if (!choice || (choice.tagName === 'FORM' && event.type === 'click')) return;
                if (event.type === 'click' && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
                event.preventDefault();
                const code = choice.dataset.switchLanguage;
                document.documentElement.lang = code;
                document.title = document.querySelector('h1 [lang="' + code + '"]').textContent + ' | BirrCart';
                try {
                    document.cookie = 'birrcart_language=' + code + '; Path=/; Max-Age=31536000; SameSite=Lax' +
                        (location.protocol === 'https:' ? '; Secure' : '');
                    if (choice.tagName === 'A' && !document.cookie.split('; ').includes('birrcart_language=' + code)) {
                        location.assign(choice.href);
                        return;
                    }
                } catch {
                    if (choice.tagName === 'A') location.assign(choice.href);
                }
                const locationUrl = new URL(location.href);
                if (locationUrl.searchParams.has('view_language')) {
                    locationUrl.searchParams.set('view_language', code);
                    history.replaceState(history.state, '', locationUrl);
                }
                const next = '[data-switch-language="' + (code === 'en' ? 'am' : 'en') + '"]';
                choices.querySelector('a' + next + ', ' + next + ' button')?.focus();
            };
            choices.addEventListener('click', switchLanguage);
            choices.addEventListener('submit', switchLanguage);
        })();
    </script>
</body>
</html>
