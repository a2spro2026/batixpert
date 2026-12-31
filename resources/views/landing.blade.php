<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0F1B3A">
    <title>BatiXpert — Matériaux de construction, livrés sur vos chantiers</title>
    <meta name="description" content="BatiXpert : fer à béton, ciment, agrégats, briques, fil d'attache et pointes… Matériaux de construction de qualité, marques reconnues, livraison sur chantier.">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
    {{-- Pas de manifest ici : l’install PWA se fait depuis /app (sinon l’icône ouvre la vitrine). --}}
    <link rel="preconnect" href="https://fonts.bunny.net" crossorigin>
    <script>
        (function () {
            var standalone = window.matchMedia('(display-mode: standalone)').matches
                || window.navigator.standalone === true;
            if (standalone) {
                location.replace('/app/');
            }
        })();
    </script>
    <link rel="stylesheet" href="https://fonts.bunny.net/css?family=inter:400,500,600,700,800&display=swap">
    <style>
        :root {
            --navy: #1E3A8A;
            --navy-dark: #14275f;
            --orange: #F97316;
            --orange-dark: #ea580c;
            --ink: #0f172a;
            --muted: #475569;
            --line: #e2e8f0;
            --soft: #f8fafc;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink); background: #fff; line-height: 1.6; -webkit-font-smoothing: antialiased; }
        a { color: inherit; text-decoration: none; }
        img { max-width: 100%; display: block; }
        .wrap { width: min(1180px, 92%); margin-inline: auto; }

        /* ───── Boutons ───── */
        .btn { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; border: 0; cursor: pointer; font: inherit; font-weight: 700; font-size: .95rem; padding: .8rem 1.5rem; border-radius: 999px; transition: transform .15s, box-shadow .15s, background .15s; }
        .btn:active { transform: translateY(1px); }
        .btn-primary { background: var(--orange); color: #fff; box-shadow: 0 8px 20px -8px rgba(249,115,22,.7); }
        .btn-primary:hover { background: var(--orange-dark); }
        .btn-ghost { background: rgba(255,255,255,.12); color: #fff; border: 1px solid rgba(255,255,255,.35); }
        .btn-ghost:hover { background: rgba(255,255,255,.22); }
        .btn-outline { background: #fff; color: var(--navy); border: 1.5px solid var(--navy); }
        .btn-outline:hover { background: var(--navy); color: #fff; }
        .btn-sm { padding: .55rem 1.1rem; font-size: .85rem; }

        /* ───── Header (transparent sur le hero, devient blanc au défilement) ───── */
        header.top { position: fixed; inset: 0 0 auto 0; z-index: 60; transition: background .3s, box-shadow .3s, border-color .3s; border-bottom: 1px solid transparent; color: #fff; }
        header.top.scrolled { background: rgba(255,255,255,.96); backdrop-filter: blur(14px); box-shadow: 0 10px 30px -18px rgba(15,23,42,.35); border-bottom-color: var(--line); color: var(--ink); }
        .top .wrap { display: flex; align-items: center; justify-content: space-between; height: 78px; gap: 1.5rem; transition: height .3s; }
        header.top.scrolled .wrap { height: 66px; }
        .brand { display: flex; align-items: center; gap: .7rem; font-weight: 800; font-size: 1.3rem; letter-spacing: -.02em; color: #fff; transition: color .3s; }
        header.top.scrolled .brand { color: var(--navy); }
        .brand .mark { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: linear-gradient(135deg, var(--orange), #fb923c); color: #fff; font-size: 1.15rem; font-weight: 800; box-shadow: 0 8px 18px -8px rgba(249,115,22,.8); }
        .brand b { color: var(--orange); font-weight: 800; }
        nav.menu { display: flex; align-items: center; gap: .15rem; font-weight: 600; font-size: .92rem; padding: .3rem; border-radius: 999px; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.18); backdrop-filter: blur(8px); transition: background .3s, border-color .3s; }
        header.top.scrolled nav.menu { background: #f1f5f9; border-color: var(--line); }
        nav.menu a { position: relative; display: inline-flex; align-items: center; gap: .45rem; padding: .55rem 1.05rem; border-radius: 999px; color: rgba(255,255,255,.9); transition: color .25s, background .25s, box-shadow .25s, transform .2s; }
        nav.menu a svg { width: 15px; height: 15px; opacity: .85; flex: none; }
        nav.menu a:hover { background: rgba(255,255,255,.2); color: #fff; transform: translateY(-1px); }
        nav.menu a.active { background: #fff; color: var(--navy); box-shadow: 0 6px 16px -8px rgba(15,23,42,.55); }
        nav.menu a.active svg { color: var(--orange); opacity: 1; }
        header.top.scrolled nav.menu a { color: var(--muted); }
        header.top.scrolled nav.menu a:hover { background: #e2e8f0; color: var(--navy); }
        header.top.scrolled nav.menu a.active { background: var(--navy); color: #fff; box-shadow: 0 8px 18px -8px rgba(30,58,138,.7); }
        header.top.scrolled nav.menu a.active svg { color: #fdba74; }
        .top .actions { display: flex; align-items: center; gap: .7rem; }
        .top .btn svg { width: 16px; height: 16px; flex: none; }
        .top .btn-pro { background: rgba(255,255,255,.12); color: #fff; border: 1.5px solid rgba(255,255,255,.5); backdrop-filter: blur(6px); }
        .top .btn-pro:hover { background: #fff; color: var(--navy); border-color: #fff; transform: translateY(-1px); }
        header.top.scrolled .btn-pro { background: #fff; color: var(--navy); border-color: var(--navy); }
        header.top.scrolled .btn-pro:hover { background: var(--navy); color: #fff; box-shadow: 0 10px 20px -10px rgba(30,58,138,.8); }
        .top .btn-cta { position: relative; overflow: hidden; background: linear-gradient(135deg, #fb923c, var(--orange) 55%, var(--orange-dark)); color: #fff; box-shadow: 0 10px 22px -10px rgba(249,115,22,.9), inset 0 1px 0 rgba(255,255,255,.35); }
        .top .btn-cta::after { content: ''; position: absolute; top: 0; left: -80%; width: 50%; height: 100%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.55), transparent); transform: skewX(-20deg); transition: left .6s; }
        .top .btn-cta:hover { transform: translateY(-2px); box-shadow: 0 16px 28px -12px rgba(249,115,22,1), inset 0 1px 0 rgba(255,255,255,.4); }
        .top .btn-cta:hover::after { left: 130%; }
        .burger { display: none; width: 42px; height: 42px; border-radius: 12px; border: 1px solid rgba(255,255,255,.4); background: rgba(255,255,255,.12); cursor: pointer; place-items: center; color: inherit; }
        header.top.scrolled .burger { border-color: var(--line); background: #fff; color: var(--navy); }
        .burger span, .burger span::before, .burger span::after { display: block; width: 18px; height: 2px; background: currentColor; border-radius: 2px; position: relative; content: ''; transition: transform .25s, top .25s, opacity .25s; }
        .burger span::before { position: absolute; top: -6px; }
        .burger span::after { position: absolute; top: 6px; }
        .burger.open span { background: transparent; }
        .burger.open span::before { top: 0; transform: rotate(45deg); }
        .burger.open span::after { top: 0; transform: rotate(-45deg); }
        .mobile-menu { display: none; position: fixed; inset: 0 0 auto 0; top: 0; padding: 90px 1.2rem 1.4rem; background: rgba(15,23,60,.98); z-index: 55; flex-direction: column; gap: .3rem; box-shadow: 0 30px 60px -20px rgba(0,0,0,.6); }
        .mobile-menu.open { display: flex; }
        .mobile-menu a { padding: .9rem 1rem; border-radius: 12px; color: #e2e8f0; font-weight: 600; }
        .mobile-menu a:hover { background: rgba(255,255,255,.08); }
        .mobile-menu .btn { margin-top: .6rem; }

        /* ───── Hero ───── */
        .hero { position: relative; color: #fff; overflow: hidden; min-height: 100vh; display: flex; align-items: center; background: linear-gradient(120deg, var(--navy-dark), var(--navy) 55%, #1d4ed8); }
        .hero::before { content: ''; position: absolute; inset: 0; background: url('/images/landing/hero.jpg') center/cover no-repeat, url('/images/construction-bg.jpg') center/cover no-repeat; }
        .hero::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,22,60,.9) 0%, rgba(10,22,60,.62) 48%, rgba(10,22,60,.18) 100%), linear-gradient(0deg, rgba(10,22,60,.55), transparent 35%); }
        .hero .wrap { position: relative; z-index: 1; padding: 8rem 0 6rem; max-width: 1180px; }
        .eyebrow { display: inline-block; font-size: .78rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #fdba74; margin-bottom: 1rem; }
        .hero h1 { font-size: clamp(2.1rem, 5vw, 3.7rem); line-height: 1.08; font-weight: 800; letter-spacing: -.03em; max-width: 780px; }
        .hero h1 em { font-style: normal; color: #fdba74; }
        .hero p.lead { margin-top: 1.4rem; max-width: 620px; font-size: 1.12rem; color: #dbe5ff; }
        .hero-grid { display: grid; grid-template-columns: minmax(280px, 400px) 1fr; align-items: center; gap: 3.5rem; }
        .hero-photo { position: relative; margin: 0; border-radius: 28px; overflow: hidden; aspect-ratio: 3 / 4; border: 3px solid rgba(255,255,255,.55); box-shadow: 0 40px 80px -30px rgba(0,0,0,.7), 0 0 0 10px rgba(255,255,255,.08); transform: rotate(-2deg); }
        .hero-photo img { width: 100%; height: 100%; object-fit: cover; }
        .hero-photo figcaption { position: absolute; inset: auto 0 0 0; padding: 3rem 1.2rem 1.1rem; background: linear-gradient(0deg, rgba(10,22,60,.9), transparent); }
        .hero-photo figcaption b { display: block; font-size: 1.02rem; }
        .hero-photo figcaption span { font-size: .82rem; color: #fdba74; font-weight: 600; }
        .hero .cta { margin-top: 2.2rem; display: flex; flex-wrap: wrap; gap: .8rem; }
        .hero .badges { margin-top: 3rem; display: flex; flex-wrap: wrap; gap: 1.8rem; font-size: .9rem; color: #c7d6ff; font-weight: 600; }
        .hero .badges span::before { content: '✓'; color: #fdba74; margin-right: .45rem; font-weight: 800; }

        /* ───── Sections ───── */
        section { padding: 5rem 0; }
        section.alt { background: var(--soft); }
        section[id] { scroll-margin-top: 64px; }
        .head { max-width: 720px; margin-bottom: 2.8rem; }
        .head.center { margin-inline: auto; text-align: center; }
        .head .tag { color: var(--orange); font-weight: 800; font-size: .8rem; letter-spacing: .14em; text-transform: uppercase; }
        .head h2 { margin-top: .5rem; font-size: clamp(1.7rem, 3.3vw, 2.4rem); line-height: 1.15; letter-spacing: -.02em; font-weight: 800; color: var(--navy-dark); }
        .head p { margin-top: .9rem; color: var(--muted); font-size: 1.03rem; }

        /* ───── Cartes photo (avec repli si image absente) ───── */
        .ph { position: relative; overflow: hidden; background: linear-gradient(135deg, var(--g1, #cbd5e1), var(--g2, #94a3b8)); }
        .ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
        .ph .ico { position: absolute; inset: 0; display: grid; place-items: center; font-size: 3.4rem; opacity: .85; }
        .grid-products { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1.4rem; }
        .card { background: #fff; border: 1px solid var(--line); border-radius: 18px; overflow: hidden; display: flex; flex-direction: column; transition: transform .2s, box-shadow .2s; }
        .card:hover { transform: translateY(-4px); box-shadow: 0 18px 36px -18px rgba(15,23,42,.35); }
        .card:hover .ph img { transform: scale(1.06); }
        .card .ph { aspect-ratio: 4 / 3; }
        .card .body { padding: 1.2rem 1.3rem 1.4rem; display: flex; flex-direction: column; gap: .5rem; flex: 1; }
        .card h3 { font-size: 1.1rem; font-weight: 800; color: var(--navy-dark); }
        .card p { color: var(--muted); font-size: .93rem; flex: 1; }
        /* ───── Marques par famille de produit ───── */
        .brand-groups { display: grid; gap: 1.6rem; }
        .bgroup { display: grid; grid-template-columns: 300px 1fr; background: #fff; border: 1px solid var(--line); border-radius: 22px; overflow: hidden; box-shadow: 0 14px 34px -26px rgba(15,23,42,.45); }
        .bgroup .cover { position: relative; min-height: 190px; color: #fff; display: flex; align-items: flex-end; }
        .bgroup .cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .bgroup .cover::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(10,22,60,.9), rgba(10,22,60,.15) 70%); }
        .bgroup .cover div { position: relative; z-index: 1; padding: 1.2rem 1.3rem; }
        .bgroup .cover small { display: block; font-size: .72rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #fdba74; }
        .bgroup .cover b { font-size: 1.35rem; letter-spacing: -.02em; }
        .bgroup .list { padding: 1.5rem; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: .9rem; align-content: center; }
        .brand-frame { display: flex; align-items: center; gap: .85rem; padding: .85rem 1rem; border: 1.5px solid var(--line); border-radius: 16px; background: linear-gradient(180deg, #fff, #f8fafc); transition: border-color .2s, transform .2s, box-shadow .2s; }
        .brand-frame:hover { border-color: var(--c, var(--orange)); transform: translateY(-3px); box-shadow: 0 14px 26px -18px var(--c, var(--orange)); }
        .brand-frame .mono { flex: none; width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; font-weight: 800; font-size: 1rem; letter-spacing: .02em; color: #fff; background: var(--c, var(--navy)); }
        .brand-frame .nm { font-weight: 800; color: var(--navy-dark); line-height: 1.2; font-size: .98rem; }
        .brand-frame .nm span { display: block; font-size: .72rem; font-weight: 600; color: #94a3b8; letter-spacing: .06em; text-transform: uppercase; margin-top: .15rem; }
        .brand-note { margin-top: 1.4rem; color: var(--muted); font-size: .85rem; text-align: center; }

        /* ───── Chantiers ───── */
        .grid-sites { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.2rem; }
        .site { border-radius: 18px; min-height: 270px; display: flex; align-items: flex-end; color: #fff; }
        .site .cap { position: relative; z-index: 2; width: 100%; padding: 3rem 1.3rem 1.2rem; background: linear-gradient(0deg, rgba(15,23,42,.88), rgba(15,23,42,0)); }
        .site .cap b { display: block; font-size: 1.05rem; }
        .site .cap span { font-size: .85rem; color: #cbd5e1; }
        .site:hover img { transform: scale(1.05); }

        /* ───── Arguments ───── */
        .grid-why { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.4rem; }
        .why { background: #fff; border: 1px solid var(--line); border-radius: 18px; padding: 1.6rem; }
        .why .n { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 12px; font-size: 1.4rem; background: #fff7ed; margin-bottom: 1rem; }
        .why h3 { font-size: 1.05rem; font-weight: 800; color: var(--navy-dark); margin-bottom: .35rem; }
        .why p { color: var(--muted); font-size: .93rem; }

        /* ───── Bandeau CTA ───── */
        .band { background: linear-gradient(120deg, var(--navy-dark), var(--navy)); color: #fff; text-align: center; padding: 4.5rem 0; }
        .band h2 { font-size: clamp(1.6rem, 3.4vw, 2.3rem); font-weight: 800; letter-spacing: -.02em; }
        .band p { margin: .9rem auto 1.8rem; max-width: 580px; color: #dbe5ff; }

        /* ───── Pied de page ───── */
        footer { background: #0b1533; color: #94a3b8; padding: 2.6rem 0; font-size: .9rem; }
        footer .wrap { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
        footer .brand { color: #fff; font-size: 1.1rem; }
        footer a:hover { color: #fff; }

        /* ───── Modal ───── */
        .modal { position: fixed; inset: 0; z-index: 100; display: none; align-items: center; justify-content: center; padding: 1rem; background: rgba(8,15,40,.65); backdrop-filter: blur(4px); }
        .modal.open { display: flex; }
        .dialog { background: #fff; width: min(520px, 100%); max-height: 94vh; overflow-y: auto; border-radius: 22px; padding: 1.8rem 1.6rem 1.6rem; position: relative; box-shadow: 0 30px 80px -20px rgba(0,0,0,.5); animation: pop .22s ease; }
        @keyframes pop { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
        .dialog h3 { font-size: 1.4rem; font-weight: 800; color: var(--navy-dark); letter-spacing: -.02em; }
        .dialog .sub { color: var(--muted); font-size: .92rem; margin: .3rem 0 1.2rem; }
        .close { position: absolute; top: .9rem; right: .9rem; width: 34px; height: 34px; border-radius: 50%; border: 0; background: #f1f5f9; cursor: pointer; font-size: 1.1rem; color: var(--muted); }
        .close:hover { background: #e2e8f0; }
        .field { margin-bottom: .95rem; }
        .field label { display: block; font-size: .78rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #334155; margin-bottom: .3rem; }
        .field label i { color: var(--orange); font-style: normal; }
        .field input, .field select, .field textarea { width: 100%; font: inherit; font-size: .95rem; padding: .7rem .85rem; border: 1.5px solid var(--line); border-radius: 12px; background: #fff; color: var(--ink); outline: none; transition: border-color .15s, box-shadow .15s; }
        .field textarea { resize: vertical; min-height: 84px; }
        .field input:focus, .field select:focus, .field textarea:focus { border-color: var(--navy-light, #2563EB); box-shadow: 0 0 0 3px rgba(37,99,235,.15); }
        .field.err input, .field.err select { border-color: #ef4444; }
        .field .msg { color: #dc2626; font-size: .78rem; margin-top: .25rem; display: none; }
        .field.err .msg { display: block; }
        .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; }
        .hp { position: absolute !important; left: -9999px; width: 1px; height: 1px; opacity: 0; }
        .alert { padding: .8rem 1rem; border-radius: 12px; font-size: .9rem; margin-bottom: 1rem; display: none; }
        .alert.error { display: block; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
        .success { text-align: center; padding: 1.4rem .4rem .6rem; display: none; }
        .success .ok { width: 64px; height: 64px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: grid; place-items: center; font-size: 2rem; margin: 0 auto 1rem; }
        .success h3 { margin-bottom: .4rem; }
        .success p { color: var(--muted); margin-bottom: 1.4rem; }
        .dialog.done form, .dialog.done .head-form { display: none; }
        .dialog.done .success { display: block; }
        .submit { width: 100%; margin-top: .4rem; padding: .95rem; }
        .submit[disabled] { opacity: .65; cursor: wait; }

        /* ───── Panneau connexion (Espace pro) ───── */
        #loginModal { background: rgba(6,12,32,.55); backdrop-filter: blur(10px); }
        #loginDialog.login-panel {
            width: min(400px, 100%);
            padding: 0;
            border-radius: 24px;
            overflow: hidden;
            background: linear-gradient(165deg, rgba(15,27,58,.96), rgba(10,18,42,.98));
            border: 1px solid rgba(255,255,255,.14);
            box-shadow: 0 40px 80px -24px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,255,255,.12);
            color: #fff;
        }
        #loginDialog .login-top {
            padding: 1.55rem 1.55rem 1.15rem;
            border-bottom: 1px solid rgba(255,255,255,.08);
            background: linear-gradient(180deg, rgba(249,115,22,.12), transparent);
        }
        #loginDialog .login-top .badge {
            display: inline-flex; align-items: center; gap: .45rem;
            font-size: .7rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase;
            color: #fdba74; margin-bottom: .55rem;
        }
        #loginDialog .login-top .badge span {
            width: 22px; height: 22px; border-radius: 7px; display: grid; place-items: center;
            background: linear-gradient(135deg, var(--orange), #fb923c); color: #fff; font-size: .75rem; letter-spacing: 0;
        }
        #loginDialog .login-top h3 { margin: 0; font-size: 1.35rem; font-weight: 800; letter-spacing: -.02em; color: #fff; }
        #loginDialog .login-body { padding: 1.35rem 1.55rem 1.55rem; }
        #loginDialog .close {
            top: .85rem; right: .85rem; background: rgba(255,255,255,.08); color: rgba(255,255,255,.75); border: 1px solid rgba(255,255,255,.12);
        }
        #loginDialog .close:hover { background: rgba(255,255,255,.16); color: #fff; }
        #loginDialog .field { margin-bottom: 1rem; }
        #loginDialog .field label { color: rgba(226,232,240,.75); font-size: .72rem; letter-spacing: .08em; }
        #loginDialog .field input,
        #loginDialog .field select {
            background: rgba(255,255,255,.06);
            border: 1.5px solid rgba(255,255,255,.14);
            color: #fff;
            border-radius: 14px;
            padding: .85rem 1rem;
            font-size: .95rem;
        }
        #loginDialog .field select option { color: #0f172a; background: #fff; }
        #loginDialog .field input::placeholder { color: rgba(148,163,184,.85); }
        #loginDialog .field input:focus,
        #loginDialog .field select:focus {
            border-color: rgba(249,115,22,.85);
            box-shadow: 0 0 0 3px rgba(249,115,22,.2);
            background: rgba(255,255,255,.09);
        }
        #loginDialog .field.err input,
        #loginDialog .field.err select { border-color: #f87171; }
        #loginDialog .field .msg { color: #fda4af; }
        #loginDialog .secret { position: relative; }
        #loginDialog .secret input { padding-right: 3rem; text-transform: none; }
        #loginDialog .secret input::-ms-reveal { display: none; }
        #loginDialog .secret-toggle { position: absolute; top: 50%; right: .4rem; transform: translateY(-50%); width: 2.4rem; height: 2.4rem; display: grid; place-items: center; padding: 0; border: 0; border-radius: 10px; background: transparent; color: rgba(226,232,240,.7); cursor: pointer; }
        #loginDialog .secret-toggle:hover, #loginDialog .secret-toggle:focus-visible { color: #fdba74; background: rgba(255,255,255,.08); }
        #loginDialog .secret-toggle svg { width: 20px; height: 20px; }
        #loginDialog .secret-toggle[aria-pressed="false"] .eye-off, #loginDialog .secret-toggle[aria-pressed="true"] .eye-on { display: none; }
        #loginDialog .alert.error {
            background: rgba(127,29,29,.35);
            border-color: rgba(248,113,113,.35);
            color: #fecaca;
        }
        #loginDialog .login-submit {
            width: 100%; margin-top: .55rem; padding: .95rem 1rem;
            border: 0; border-radius: 999px; cursor: pointer; font: inherit; font-weight: 800; font-size: .95rem;
            color: #fff;
            background: linear-gradient(135deg, #fb923c, var(--orange) 55%, var(--orange-dark));
            box-shadow: 0 12px 28px -12px rgba(249,115,22,.95), inset 0 1px 0 rgba(255,255,255,.35);
            transition: transform .15s, box-shadow .15s;
        }
        #loginDialog .login-submit:hover { transform: translateY(-1px); box-shadow: 0 16px 32px -12px rgba(249,115,22,1); }
        #loginDialog .login-submit[disabled] { opacity: .65; cursor: wait; transform: none; }

        @media (max-width: 860px) {
            nav.menu { display: none; }
            section { padding: 3.6rem 0; }
            .hero .wrap { padding: 7rem 0 4rem; }
            .hero { min-height: 92vh; }
            .hero-grid { grid-template-columns: 1fr; gap: 2.2rem; }
            .hero-photo { order: 2; max-width: 320px; margin-inline: auto; transform: none; }
            .top .btn-pro { display: none; }
            .burger { display: grid; }
            .bgroup { grid-template-columns: 1fr; }
            .bgroup .cover { min-height: 150px; }
        }
        @media (max-width: 480px) { .row2 { grid-template-columns: 1fr; gap: 0; } }
    </style>
</head>
<body>

<header class="top" id="topbar">
    <div class="wrap">
        <a href="/" class="brand"><span class="mark">B</span><span>Bati<b>Xpert</b></span></a>
        <nav class="menu" id="mainMenu">
            <a href="#produits"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>Produits</a>
            <a href="#marques"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z"/></svg>Marques</a>
            <a href="#chantiers"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/></svg>Chantiers</a>
            <a href="#pourquoi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>Pourquoi nous</a>
        </nav>
        <div class="actions">
            <button type="button" class="btn btn-pro btn-sm" data-open-login><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Espace pro</button>
            <button class="btn btn-primary btn-cta btn-sm" data-open-contact><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>Contactez-nous</button>
            <button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
        </div>
    </div>
</header>
<div class="mobile-menu" id="mobileMenu">
    <a href="#produits">Produits</a>
    <a href="#marques">Marques</a>
    <a href="#chantiers">Chantiers</a>
    <a href="#pourquoi">Pourquoi nous</a>
    <button type="button" class="btn btn-primary" data-open-login>Espace pro</button>
    <button class="btn btn-primary" data-open-contact>Contactez-nous</button>
</div>

<section class="hero" style="padding:0">
    <div class="wrap hero-grid">
        <figure class="hero-photo">
            <img src="/images/landing/equipe-hero.jpg" alt="Un maçon et une technicienne sur chantier" onerror="this.parentNode.remove()">
            <figcaption><b>Des équipes à votre écoute</b><span>Sur le terrain, à vos côtés</span></figcaption>
        </figure>
        <div class="hero-copy">
        <span class="eyebrow">Matériaux de construction</span>
        <h1>Tout pour bâtir solide, <em>livré directement sur votre chantier.</em></h1>
        <p class="lead">Fer à béton, ciment, agrégats, briques, fil d'attache et pointes… BatiXpert approvisionne revendeurs, entrepreneurs, promoteurs et particuliers avec des produits de marques reconnues, au bon prix et dans les délais.</p>
        <div class="cta">
            <button class="btn btn-primary" data-open-contact>Contactez-nous</button>
            <a href="#produits" class="btn btn-ghost">Découvrir nos produits</a>
        </div>
        <div class="badges">
            <span>Marques reconnues</span>
            <span>Livraison sur chantier</span>
            <span>Tarifs professionnels</span>
            <span>Suivi personnalisé</span>
        </div>
        </div>
    </div>
</section>

<section id="produits">
    <div class="wrap">
        <div class="head">
            <span class="tag">Nos produits</span>
            <h2>Une gamme complète pour le gros œuvre et la finition</h2>
            <p>Des matériaux sélectionnés pour leur fiabilité, disponibles en quantité pour vos chantiers, petits ou grands.</p>
        </div>
        <div class="grid-products">
            @php
                $products = [
                    ['img' => 'fer-beton', 'ico' => '🏗️', 'g' => ['#475569', '#1e293b'], 'title' => 'Fer à béton', 'text' => "Ronds à béton Sonasid, Univers Acier et Somasteel, en barres et en couronnes, pour fondations, dalles, poteaux et poutres."],
                    ['img' => 'ciment', 'ico' => '🧱', 'g' => ['#94a3b8', '#475569'], 'title' => 'Ciment', 'text' => "Ciments LafargeHolcim, Cimat et Asment Témara : résistance, régularité et conformité aux normes."],
                    ['img' => 'fil-pointes', 'ico' => '🔩', 'g' => ['#a8a29e', '#57534e'], 'title' => "Fil d'attache et pointes", 'text' => "Fil recuit, pointes et accessoires de ferraillage pour un chantier propre et solide."],
                    ['img' => 'agregats', 'ico' => '⛰️', 'g' => ['#d6b98c', '#a07844'], 'title' => 'Agrégats', 'text' => "Sable, gravier et concassés calibrés pour béton, mortier, remblais et voirie."],
                    ['img' => 'brique-rouge', 'ico' => '🧱', 'g' => ['#ea7a4f', '#b4401c'], 'title' => 'Brique rouge', 'text' => "Briques de terre cuite des grandes briqueteries du pays, pleines et creuses, pour des murs durables."],
                    ['img' => 'parpaing', 'ico' => '🏠', 'g' => ['#cbd5e1', '#64748b'], 'title' => 'Parpaings & hourdis', 'text' => "Agglos, hourdis et poutrelles pour planchers et élévations rapides."],
                    ['img' => 'bois-coffrage', 'ico' => '🪵', 'g' => ['#d6a76b', '#8b5a2b'], 'title' => 'Bois de coffrage', 'text' => "Planches et panneaux de coffrage robustes et réutilisables pour dalles, poteaux, poutres et voiles."],
                    ['img' => 'rouleaux-bitume', 'ico' => '🛢️', 'g' => ['#334155', '#0f172a'], 'title' => 'Rouleaux de bitume', 'text' => "Membranes d'étanchéité bitumineuses pour toitures-terrasses, fondations et ouvrages enterrés."],
                ];
            @endphp
            @foreach ($products as $p)
                <article class="card">
                    <div class="ph" style="--g1: {{ $p['g'][0] }}; --g2: {{ $p['g'][1] }}">
                        <span class="ico">{{ $p['ico'] }}</span>
                        <img src="/images/landing/{{ $p['img'] }}.jpg" alt="{{ $p['title'] }}" loading="lazy" onerror="this.remove()">
                    </div>
                    <div class="body">
                        <h3>{{ $p['title'] }}</h3>
                        <p>{{ $p['text'] }}</p>
                    </div>
                </article>
            @endforeach
        </div>
    </div>
</section>

<section id="marques" class="alt">
    <div class="wrap">
        <div class="head center">
            <span class="tag">Marques</span>
            <h2>Des marques de confiance, reconnues sur le marché</h2>
            <p>Nous travaillons avec des fabricants établis pour vous garantir qualité, traçabilité et disponibilité.</p>
        </div>
        @php
            $brandGroups = [
                ['label' => 'Fer à béton', 'sub' => 'Aciers & armatures', 'img' => 'fer-beton', 'color' => '#1E3A8A', 'brands' => [
                    ['Sonasid', 'SO'], ['Univers Acier', 'UA'], ['Somasteel', 'SS'],
                ]],
                ['label' => 'Brique rouge', 'sub' => 'Terre cuite', 'img' => 'brique-rouge', 'color' => '#c2410c', 'brands' => [
                    ['Amina Brique', 'AB'], ['Samara Brique', 'SB'], ['Somabrique', 'SM'], ['Extrabrique', 'EB'], ['Briqueterie Sidi Kacem', 'SK'], ['Briqueterie Fès', 'BF'],
                ]],
                ['label' => 'Ciment', 'sub' => 'Liants hydrauliques', 'img' => 'ciment', 'color' => '#475569', 'brands' => [
                    ['LafargeHolcim', 'LH'], ['Cimat', 'CI'], ['Asment Témara', 'AT'],
                ]],
            ];
        @endphp
        <div class="brand-groups">
            @foreach ($brandGroups as $g)
                <div class="bgroup">
                    <div class="cover">
                        <img src="/images/landing/{{ $g['img'] }}.jpg" alt="{{ $g['label'] }}" loading="lazy" onerror="this.remove()">
                        <div><small>{{ $g['sub'] }}</small><b>{{ $g['label'] }}</b></div>
                    </div>
                    <div class="list">
                        @foreach ($g['brands'] as [$name, $mono])
                            <div class="brand-frame" style="--c: {{ $g['color'] }}">
                                <span class="mono">{{ $mono }}</span>
                                <span class="nm">{{ $name }}<span>{{ $g['label'] }}</span></span>
                            </div>
                        @endforeach
                    </div>
                </div>
            @endforeach
        </div>
        <p class="brand-note">Les marques citées appartiennent à leurs propriétaires respectifs. Disponibilité selon arrivage.</p>
    </div>
</section>

<section id="chantiers">
    <div class="wrap">
        <div class="head">
            <span class="tag">Chantiers</span>
            <h2>Là où nos matériaux font la différence</h2>
            <p>Logements, immeubles, lotissements, voirie : nous livrons nos produits sur des chantiers de toutes tailles.</p>
        </div>
        <div class="grid-sites">
            @php
                $sites = [
                    ['img' => 'chantier-1', 'g' => ['#1e3a8a', '#0f172a'], 'title' => 'Immeubles résidentiels', 'text' => 'Fer, ciment et briques livrés par rotations'],
                    ['img' => 'chantier-2', 'g' => ['#9a3412', '#431407'], 'title' => 'Villas & constructions individuelles', 'text' => 'Du gros œuvre aux finitions'],
                    ['img' => 'chantier-3', 'g' => ['#334155', '#0f172a'], 'title' => 'Lotissements & promotions', 'text' => 'Approvisionnement régulier et suivi des quantités'],
                    ['img' => 'chantier-4', 'g' => ['#065f46', '#022c22'], 'title' => 'Voirie & aménagements', 'text' => 'Agrégats et concassés en volume'],
                ];
            @endphp
            @foreach ($sites as $s)
                <div class="site ph" style="--g1: {{ $s['g'][0] }}; --g2: {{ $s['g'][1] }}">
                    <img src="/images/landing/{{ $s['img'] }}.jpg" alt="{{ $s['title'] }}" loading="lazy" onerror="this.remove()">
                    <div class="cap"><b>{{ $s['title'] }}</b><span>{{ $s['text'] }}</span></div>
                </div>
            @endforeach
        </div>
    </div>
</section>

<section id="pourquoi" class="alt">
    <div class="wrap">
        <div class="head center">
            <span class="tag">Pourquoi BatiXpert</span>
            <h2>Ce que nos clients apprécient chez nous</h2>
        </div>
        <div class="grid-why">
            @foreach ([
                ['🚚', 'Livraison fiable', "Vos matériaux arrivent à l'heure, directement sur le chantier, pour ne jamais retarder vos équipes."],
                ['💰', 'Prix professionnels', "Des tarifs adaptés à chaque profil : revendeur, entrepreneur, promoteur ou particulier."],
                ['✅', 'Qualité garantie', "Des produits de marques reconnues, conformes aux normes, sélectionnés auprès de fournisseurs sérieux."],
                ['🤝', 'Relation de confiance', "Un interlocuteur dédié, un suivi clair de vos commandes, de vos livraisons et de vos règlements."],
                ['📦', 'Disponibilité', "Un stock suivi en continu pour répondre rapidement à vos besoins, même en grande quantité."],
                ['🏗️', 'Accompagnement chantier', "Conseils sur les quantités et les références pour vous aider à bien dimensionner vos commandes."],
            ] as [$i, $t, $d])
                <div class="why">
                    <div class="n">{{ $i }}</div>
                    <h3>{{ $t }}</h3>
                    <p>{{ $d }}</p>
                </div>
            @endforeach
        </div>
    </div>
</section>

<section class="band">
    <div class="wrap">
        <h2>Un projet ? Parlons de vos besoins.</h2>
        <p>Laissez-nous vos coordonnées : notre équipe vous recontacte rapidement avec une offre adaptée.</p>
        <button class="btn btn-primary" data-open-contact>Contactez-nous</button>
    </div>
</section>

<footer>
    <div class="wrap">
        <a href="/" class="brand">Bati<b>Xpert</b></a>
        <span>© {{ date('Y') }} BatiXpert — Matériaux de construction</span>
        <span><a href="#" data-open-login>Espace professionnel</a> · <a href="#" data-open-contact>Contactez-nous</a></span>
    </div>
</footer>

{{-- Formulaire de contact --}}
<div class="modal" id="contactModal" role="dialog" aria-modal="true" aria-labelledby="contactTitle">
    <div class="dialog" id="contactDialog">
        <button class="close" type="button" aria-label="Fermer" data-close-contact>✕</button>
        <div class="head-form">
            <h3 id="contactTitle">Contactez-nous</h3>
            <p class="sub">Remplissez ce formulaire, nous vous recontactons très vite.</p>
        </div>

        <form id="contactForm" novalidate>
            <div class="alert error" id="formError"></div>

            <div class="field" data-field="name">
                <label for="f-name">Nom complet <i>*</i></label>
                <input id="f-name" name="name" type="text" autocomplete="name" maxlength="150" placeholder="Votre nom et prénom">
                <div class="msg"></div>
            </div>

            <div class="field" data-field="role">
                <label for="f-role">Votre statut <i>*</i></label>
                <select id="f-role" name="role">
                    <option value="">— Choisir —</option>
                    <option value="gerant">Gérant</option>
                    <option value="direction">Direction</option>
                    <option value="assistant">Assistant(e)</option>
                    <option value="comptable">Comptable</option>
                    <option value="achats">Responsable achats</option>
                    <option value="chantier">Chef de chantier</option>
                    <option value="particulier">Particulier</option>
                    <option value="autre">Autre</option>
                </select>
                <div class="msg"></div>
            </div>

            <div class="field" data-field="type">
                <label for="f-type">Type de client <i>*</i></label>
                <select id="f-type" name="type">
                    <option value="">— Choisir —</option>
                    <option value="rev">Revendeur</option>
                    <option value="entr">Entrepreneur</option>
                    <option value="promo">Promoteur</option>
                    <option value="clt_div">Client divers (particulier, construction personnelle…)</option>
                </select>
                <div class="msg"></div>
            </div>

            <div class="row2">
                <div class="field" data-field="city">
                    <label for="f-city">Ville <i>*</i></label>
                    <input id="f-city" name="city" type="text" autocomplete="address-level2" maxlength="100" placeholder="Votre ville">
                    <div class="msg"></div>
                </div>
                <div class="field" data-field="phone">
                    <label for="f-phone">Téléphone <i>*</i></label>
                    <input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="30" placeholder="06 00 00 00 00">
                    <div class="msg"></div>
                </div>
            </div>

            <div class="field" data-field="email">
                <label for="f-email">E-mail <small style="text-transform:none;font-weight:500;color:#94a3b8">(facultatif)</small></label>
                <input id="f-email" name="email" type="email" autocomplete="email" maxlength="150" placeholder="vous@exemple.com">
                <div class="msg"></div>
            </div>

            <div class="field" data-field="message">
                <label for="f-message">Message <small style="text-transform:none;font-weight:500;color:#94a3b8">(facultatif)</small></label>
                <textarea id="f-message" name="message" maxlength="1500" placeholder="Produits recherchés, quantités, type de chantier…"></textarea>
                <div class="msg"></div>
            </div>

            {{-- Anti-spam : champ invisible, ne doit jamais être rempli --}}
            <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">

            <button type="submit" class="btn btn-primary submit" id="submitBtn">Envoyer ma demande</button>
        </form>

        <div class="success" id="formSuccess">
            <div class="ok">✓</div>
            <h3>Demande envoyée</h3>
            <p id="successMsg">Merci, votre demande a bien été envoyée. Nous vous recontactons très vite.</p>
            <button type="button" class="btn btn-outline" data-close-contact>Fermer</button>
        </div>
    </div>
</div>

{{-- Panneau de connexion Espace pro (même page, champs vides à l’ouverture) --}}
<div class="modal" id="loginModal" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
    <div class="dialog login-panel" id="loginDialog">
        <button class="close" type="button" aria-label="Fermer" data-close-login>✕</button>
        <div class="login-top">
            <div class="badge"><span>B</span> Accès sécurisé</div>
            <h3 id="loginTitle">Connexion</h3>
        </div>
        <div class="login-body">
            <form id="loginForm" novalidate autocomplete="off">
                <div class="alert error" id="loginError"></div>
                <div class="field" data-field="statut">
                    <label for="l-statut">Statut</label>
                    <select id="l-statut" name="statut">
                        <option value="" selected>— Choisir —</option>
                        <option value="Gerant">Gérant</option>
                        <option value="Assistant">Assistant(e)</option>
                        <option value="Commercial">Commercial</option>
                        <option value="Facturation">Facturation</option>
                        <option value="Partenaire">Partenaire</option>
                    </select>
                    <div class="msg"></div>
                </div>
                <div class="field" data-field="login">
                    <label for="l-login">Login</label>
                    <div class="secret">
                        <input id="l-login" name="login" type="password" value="" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="150" placeholder="">
                        <button type="button" class="secret-toggle" data-toggle-secret="l-login" data-label="le login" aria-pressed="false" aria-label="Afficher le login" title="Afficher le login"><svg class="eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/></svg></button>
                    </div>
                    <div class="msg"></div>
                </div>
                <div class="field" data-field="password">
                    <label for="l-password">Mot de passe</label>
                    <div class="secret">
                        <input id="l-password" name="password" type="password" value="" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="150" placeholder="">
                        <button type="button" class="secret-toggle" data-toggle-secret="l-password" data-label="le mot de passe" aria-pressed="false" aria-label="Afficher le mot de passe" title="Afficher le mot de passe"><svg class="eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/></svg></button>
                    </div>
                    <div class="msg"></div>
                </div>
                <button type="submit" class="login-submit" id="loginSubmit">Se connecter</button>
            </form>
        </div>
    </div>
</div>

<script>
(function () {
    // Compteurs Interaction (visite 1× / onglet / jour ; page vue à chaque chargement).
    // Compte pro : jamais compté (flag persistant bx_staff + token session).
    function isStaffBrowser() {
        try {
            if (localStorage.getItem('bx_staff') === '1') return true;
            if (sessionStorage.getItem('batixpert_token')) {
                // Session ERP ouverte dans cet onglet = staff (sauf portail client).
                try {
                    var u = JSON.parse(sessionStorage.getItem('batixpert_user') || 'null');
                    if (u && u.is_client_portal) return false;
                } catch (e2) {}
                return true;
            }
            return false;
        } catch (e) { return false; }
    }
    function track(event) {
        if (isStaffBrowser()) return;
        try {
            var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
            var token = null;
            try { token = sessionStorage.getItem('batixpert_token'); } catch (e3) {}
            if (token) headers['Authorization'] = 'Bearer ' + token;
            fetch('/api/public/site-stats', {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({ event: event }),
                keepalive: true
            }).catch(function () {});
        } catch (e) {}
    }
    // Si une session pro est ouverte, figer le flag pour les prochaines visites.
    try {
        if (sessionStorage.getItem('batixpert_token')) {
            var su = JSON.parse(sessionStorage.getItem('batixpert_user') || 'null');
            if (!(su && su.is_client_portal)) {
                localStorage.setItem('bx_staff', '1');
            }
        }
    } catch (e0) {}

    if (!isStaffBrowser()) {
        track('pageview');
        try {
            var visitKey = 'bx_visit_' + new Date().toISOString().slice(0, 10);
            if (!sessionStorage.getItem(visitKey)) {
                sessionStorage.setItem(visitKey, '1');
                track('visit');
            }
        } catch (e) { track('visit'); }
    }

    var bar = document.getElementById('topbar');
    var burger = document.getElementById('burger');
    var mmenu = document.getElementById('mobileMenu');
    function onScroll() { bar.classList.toggle('scrolled', window.scrollY > 40 || mmenu.classList.contains('open')); }
    function toggleMenu(force) {
        var open = typeof force === 'boolean' ? force : !mmenu.classList.contains('open');
        mmenu.classList.toggle('open', open);
        burger.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        onScroll();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    burger.addEventListener('click', function () { toggleMenu(); });
    mmenu.querySelectorAll('a, button').forEach(function (el) { el.addEventListener('click', function () { toggleMenu(false); }); });
    onScroll();

    // Lien actif selon la section visible
    var links = document.querySelectorAll('#mainMenu a');
    var sections = [].map.call(links, function (a) { return document.querySelector(a.getAttribute('href')); });
    function spy() {
        var y = window.scrollY + 140, current = -1;
        sections.forEach(function (s, i) { if (s && s.offsetTop <= y) current = i; });
        links.forEach(function (a, i) { a.classList.toggle('active', i === current); });
    }
    window.addEventListener('scroll', spy, { passive: true });
    spy();

    var modal = document.getElementById('contactModal');
    var dialog = document.getElementById('contactDialog');
    var form = document.getElementById('contactForm');
    var errBox = document.getElementById('formError');
    var btn = document.getElementById('submitBtn');
    var lastFocus = null;
    var loginModal = document.getElementById('loginModal');
    var loginForm = document.getElementById('loginForm');
    var loginErr = document.getElementById('loginError');
    var loginBtn = document.getElementById('loginSubmit');

    function anyModalOpen() {
        return modal.classList.contains('open') || loginModal.classList.contains('open');
    }
    function lockScroll(on) {
        document.body.style.overflow = on || anyModalOpen() ? 'hidden' : '';
    }

    function open(e) {
        if (e) e.preventDefault();
        track('contact');
        lastFocus = document.activeElement;
        closeLogin();
        dialog.classList.remove('done');
        modal.classList.add('open');
        lockScroll(true);
        setTimeout(function () { document.getElementById('f-name').focus(); }, 60);
    }
    function close() {
        modal.classList.remove('open');
        lockScroll(false);
        if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('[data-open-contact]').forEach(function (el) { el.addEventListener('click', open); });
    document.querySelectorAll('[data-close-contact]').forEach(function (el) { el.addEventListener('click', close); });
    modal.addEventListener('mousedown', function (e) { if (e.target === modal) close(); });

    function markAppReady() {
        try {
            sessionStorage.setItem('bx_splash_done', '1');
            sessionStorage.removeItem('bx_app_exited');
            sessionStorage.removeItem('bx_welcome_shown');
        } catch (e) {}
    }

    var secretToggles = loginForm.querySelectorAll('[data-toggle-secret]');
    function setSecretVisible(btn, visible) {
        var label = (visible ? 'Masquer ' : 'Afficher ') + btn.getAttribute('data-label');
        document.getElementById(btn.getAttribute('data-toggle-secret')).type = visible ? 'text' : 'password';
        btn.setAttribute('aria-pressed', visible ? 'true' : 'false');
        btn.setAttribute('aria-label', label);
        btn.title = label;
    }
    function hideSecrets() {
        secretToggles.forEach(function (btn) { setSecretVisible(btn, false); });
    }
    secretToggles.forEach(function (btn) {
        btn.addEventListener('click', function () { setSecretVisible(btn, btn.getAttribute('aria-pressed') !== 'true'); });
    });

    function openLogin(e) {
        if (e) e.preventDefault();
        track('espace_pro');
        // Toujours le panneau vitrine — jamais l’UI splash /app.
        lastFocus = document.activeElement;
        close();
        loginForm.reset();
        hideSecrets();
        document.getElementById('l-login').value = '';
        document.getElementById('l-password').value = '';
        document.getElementById('l-statut').value = '';
        loginErr.style.display = 'none';
        loginErr.textContent = '';
        loginForm.querySelectorAll('.field.err').forEach(function (f) { f.classList.remove('err'); });
        loginModal.classList.add('open');
        lockScroll(true);
        setTimeout(function () { document.getElementById('l-statut').focus(); }, 60);
    }
    function closeLogin() {
        hideSecrets();
        loginModal.classList.remove('open');
        lockScroll(false);
        if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('[data-open-login]').forEach(function (el) { el.addEventListener('click', openLogin); });
    document.querySelectorAll('[data-close-login]').forEach(function (el) { el.addEventListener('click', closeLogin); });
    loginModal.addEventListener('mousedown', function (e) { if (e.target === loginModal) closeLogin(); });

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (loginModal.classList.contains('open')) closeLogin();
        else if (modal.classList.contains('open')) close();
    });

    if (new URLSearchParams(window.location.search).get('login') === '1') {
        history.replaceState({}, '', '/');
        openLogin();
    }

    function setLoginFieldError(name, message) {
        var wrap = loginForm.querySelector('[data-field="' + name + '"]');
        if (!wrap) return;
        wrap.classList.add('err');
        wrap.querySelector('.msg').textContent = message;
    }

    loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        loginErr.style.display = 'none';
        loginErr.textContent = '';
        loginForm.querySelectorAll('.field.err').forEach(function (f) { f.classList.remove('err'); });

        var fd = new FormData(loginForm);
        var data = {
            statut: fd.get('statut') || '',
            login: (fd.get('login') || '').trim(),
            password: fd.get('password') || ''
        };
        var ok = true;
        if (!data.statut) { setLoginFieldError('statut', 'Veuillez sélectionner un statut.'); ok = false; }
        if (!data.login) { setLoginFieldError('login', 'Veuillez saisir votre login.'); ok = false; }
        if (!data.password) { setLoginFieldError('password', 'Veuillez saisir votre mot de passe.'); ok = false; }
        if (!ok) return;

        hideSecrets();
        loginBtn.disabled = true;
        loginBtn.textContent = 'Connexion…';
        fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(data)
        }).then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (json) { return { res: res, json: json }; });
        }).then(function (r) {
            if (r.res.ok && r.json.token) {
                sessionStorage.setItem('batixpert_token', r.json.token);
                sessionStorage.setItem('batixpert_user', JSON.stringify(r.json.user || {}));
                sessionStorage.setItem('batixpert_statut', data.statut);
                if (!(r.json.user && r.json.user.is_client_portal)) {
                    try { localStorage.setItem('bx_staff', '1'); } catch (e) {}
                }
                // Entrée ERP directe (pas de splash app après login vitrine).
                markAppReady();
                window.location.href = r.json.user && r.json.user.is_client_portal ? '/app/portal' : '/app/';
                return;
            }
            if (r.res.status === 422 && r.json.errors) {
                Object.keys(r.json.errors).forEach(function (k) { setLoginFieldError(k, r.json.errors[k][0]); });
                loginErr.textContent = r.json.message || 'Identifiants incorrects.';
                loginErr.style.display = 'block';
                return;
            }
            loginErr.textContent = (r.json && r.json.message) || 'Identifiants incorrects.';
            loginErr.style.display = 'block';
        }).catch(function () {
            loginErr.textContent = 'Connexion impossible. Vérifiez votre réseau et réessayez.';
            loginErr.style.display = 'block';
        }).finally(function () {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Se connecter';
        });
    });

    function setError(name, message) {
        var wrap = form.querySelector('[data-field="' + name + '"]');
        if (!wrap) return;
        wrap.classList.add('err');
        wrap.querySelector('.msg').textContent = message;
    }
    function clearErrors() {
        errBox.style.display = 'none';
        errBox.textContent = '';
        form.querySelectorAll('.field.err').forEach(function (f) { f.classList.remove('err'); });
    }

    function validate(data) {
        var ok = true;
        if (data.name.trim().length < 3) { setError('name', 'Veuillez saisir votre nom complet.'); ok = false; }
        if (!data.role) { setError('role', 'Veuillez indiquer votre statut.'); ok = false; }
        if (!data.type) { setError('type', 'Veuillez choisir votre profil.'); ok = false; }
        if (!data.city.trim()) { setError('city', 'Veuillez indiquer votre ville.'); ok = false; }
        if (!/^[0-9+().\-\s]{6,30}$/.test(data.phone.trim())) { setError('phone', 'Numéro de téléphone invalide.'); ok = false; }
        if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) { setError('email', 'Adresse e-mail invalide.'); ok = false; }
        return ok;
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearErrors();
        var fd = new FormData(form);
        var data = {
            name: fd.get('name') || '', role: fd.get('role') || '', type: fd.get('type') || '', city: fd.get('city') || '',
            phone: fd.get('phone') || '', email: fd.get('email') || '', message: fd.get('message') || '',
            website: fd.get('website') || ''
        };
        if (!validate(data)) return;

        btn.disabled = true;
        btn.textContent = 'Envoi en cours…';
        fetch('/api/public/prospects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(data)
        }).then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (json) { return { res: res, json: json }; });
        }).then(function (r) {
            if (r.res.ok) {
                if (r.json && r.json.message) document.getElementById('successMsg').textContent = r.json.message;
                form.reset();
                dialog.classList.add('done');
                return;
            }
            if (r.res.status === 422 && r.json.errors) {
                Object.keys(r.json.errors).forEach(function (k) { setError(k, r.json.errors[k][0]); });
                return;
            }
            errBox.textContent = r.res.status === 429
                ? 'Trop de tentatives. Merci de réessayer dans quelques minutes.'
                : 'Une erreur est survenue. Merci de réessayer.';
            errBox.style.display = 'block';
        }).catch(function () {
            errBox.textContent = 'Connexion impossible. Vérifiez votre réseau et réessayez.';
            errBox.style.display = 'block';
        }).finally(function () {
            btn.disabled = false;
            btn.textContent = 'Envoyer ma demande';
        });
    });
})();
</script>
</body>
</html>
