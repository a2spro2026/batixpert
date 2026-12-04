import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, User, Eye, EyeOff, ArrowRight, Shield, BadgeCheck, ChevronDown, HardHat, Receipt, Boxes, Wallet } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LoginBrandLogo } from '../components/LoginBrand';
const STATUT_OPTIONS = [
    { value: 'Gerant', label: 'Gérant' },
    { value: 'Assistant', label: 'Assistant(e)' },
    { value: 'Commercial', label: 'Commercial' },
    { value: 'Facturation', label: 'Facturation' },
    { value: 'Partenaire', label: 'Partenaire' },
];

const FEATURES = [
    { icon: HardHat, label: 'Chantiers' },
    { icon: Receipt, label: 'Facturation' },
    { icon: Boxes, label: 'Stock' },
    { icon: Wallet, label: 'Trésorerie' },
];

const TEXT_SECURITY_SUPPORTED = typeof CSS !== 'undefined' && CSS.supports?.('-webkit-text-security', 'disc');

const NO_AUTOFILL = { 'data-lpignore': 'true', 'data-1p-ignore': '', 'data-form-type': 'other' };

const FIELD_BASE = 'relative rounded-xl border transition-all duration-200 overflow-hidden bg-white/[0.06]';
const FIELD_IDLE = 'border-white/15 hover:border-white/30';
const FIELD_FOCUS = 'border-brand-orange bg-white/[0.1] shadow-[0_0_0_4px_rgba(249,115,22,0.16)]';
const INPUT_CLS = 'block w-full pl-11 pr-11 py-3 text-sm text-white bg-transparent outline-none placeholder:text-slate-400';

function RevealButton({ visible, onToggle, label }) {
    return (
        <motion.button
            type="button"
            onClick={onToggle}
            whileTap={{ scale: 0.9 }}
            aria-label={visible ? `Masquer ${label}` : `Afficher ${label}`}
            title={visible ? `Masquer ${label}` : `Afficher ${label}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-[2] p-1.5 rounded-lg text-slate-400 hover:text-brand-orange hover:bg-white/10 transition-colors"
        >
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={visible ? 'hide' : 'show'}
                    initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                    className="block"
                >
                    {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </motion.span>
            </AnimatePresence>
        </motion.button>
    );
}

function PasswordField({ value, onChange, showPassword, onToggle, locked, onUnlock, label = 'Mot de passe', placeholder = 'Votre mot de passe' }) {
    const [focused, setFocused] = useState(false);
    const hasValue = value.length > 0;

    return (
        <div className="relative">
            <label htmlFor="bx-pass" className="login-label">{label}</label>
            <div className={`${FIELD_BASE} ${focused ? FIELD_FOCUS : hasValue ? 'border-white/30' : FIELD_IDLE}`}>
                {focused && (
                    <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-brand-orange to-transparent password-scan-line pointer-events-none z-10" />
                )}

                <Lock
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors duration-200 ${
                        focused ? 'text-brand-orange' : 'text-slate-400'
                    }`}
                />

                <input
                    id="bx-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    readOnly={locked}
                    onPointerDown={onUnlock}
                    onFocus={() => { onUnlock(); setFocused(true); }}
                    onBlur={() => setFocused(false)}
                    placeholder={placeholder}
                    required
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    {...NO_AUTOFILL}
                    className={`relative z-[1] ${INPUT_CLS}`}
                />

                <RevealButton visible={showPassword} onToggle={onToggle} label="le mot de passe" />
            </div>

            <AnimatePresence>
                {hasValue && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-1.5 mt-2 px-1"
                    >
                        {[1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                                    value.length >= i * 3
                                        ? 'bg-gradient-to-r from-brand-orange to-amber-400'
                                        : value.length >= i * 2
                                            ? 'bg-white/40'
                                            : 'bg-white/10'
                                }`}
                            />
                        ))}
                        <span className="text-[10px] text-slate-400 ml-1 shrink-0 w-[72px]">
                            {focused ? 'Saisie sécurisée' : ''}
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function BrandBlock({ className = '', compact = false }) {
    return (
        <div className={className}>
            <div className={`flex items-center gap-3.5 ${compact ? 'justify-center' : ''}`}>
                <LoginBrandLogo large={!compact} />
                <div>
                    <h1 className={`font-black tracking-wide leading-none text-white ${compact ? 'text-2xl' : 'text-4xl xl:text-5xl'}`}>
                        BATI<span className="text-brand-orange">XPERT</span>
                    </h1>
                    <p className="text-[10px] sm:text-xs text-blue-200/80 uppercase tracking-[0.22em] mt-1.5 font-medium">
                        Système de gestion BTP
                    </p>
                </div>
            </div>

            {!compact && (
                <>
                    <div className="mt-8 h-px w-24 bg-gradient-to-r from-brand-orange to-transparent" />
                    <p className="text-white text-2xl xl:text-3xl font-semibold leading-snug mt-6 max-w-md">
                        Pilotez votre commerce <span className="text-brand-orange">en toute simplicité.</span>
                    </p>
                    <p className="text-slate-300/80 text-sm xl:text-base leading-relaxed mt-3 max-w-md">
                        Devis, bons, facturation, stock et trésorerie réunis dans une seule plateforme.
                    </p>
                    <ul className="flex flex-wrap gap-2 mt-6">
                        {FEATURES.map(({ icon: Icon, label }) => (
                            <li
                                key={label}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-200 bg-white/[0.07] border border-white/15 backdrop-blur-md"
                            >
                                <Icon className="w-3.5 h-3.5 text-brand-orange" />
                                {label}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}

export default function Login() {
    const [loginValue, setLoginValue] = useState('');
    const [password, setPassword] = useState('');
    const [statut, setStatut] = useState('');
    const [showLogin, setShowLogin] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [locked, setLocked] = useState({ login: true, password: true });
    const [panelVisible, setPanelVisible] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loginFocused, setLoginFocused] = useState(false);
    const [statutFocused, setStatutFocused] = useState(false);
    const hiddenLoginRef = useRef(null);
    const hiddenPasswordRef = useRef(null);
    const { login } = useAuth();
    const navigate = useNavigate();

    const resetFields = useCallback(() => {
        setLoginValue('');
        setPassword('');
        setStatut('');
        setShowLogin(false);
        setShowPassword(false);
        setLocked({ login: true, password: true });
        if (hiddenLoginRef.current) hiddenLoginRef.current.value = '';
        if (hiddenPasswordRef.current) hiddenPasswordRef.current.value = '';
    }, []);

    useEffect(() => {
        resetFields();
        const onPageShow = () => {
            resetFields();
            setPanelVisible(false);
            setError('');
        };
        window.addEventListener('pageshow', onPageShow);
        return () => window.removeEventListener('pageshow', onPageShow);
    }, [resetFields]);

    const togglePanel = () => {
        setShowLogin(false);
        setShowPassword(false);
        setPanelVisible((v) => !v);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!statut) {
            setError('Veuillez sélectionner un statut');
            return;
        }
        if (!loginValue || !password) {
            setError('Veuillez saisir le login et le mot de passe');
            return;
        }

        hiddenLoginRef.current.value = loginValue;
        hiddenPasswordRef.current.value = password;
        const credentials = { login: hiddenLoginRef.current.value, password: hiddenPasswordRef.current.value };
        setLoginValue('');
        setPassword('');
        setShowLogin(false);
        setShowPassword(false);

        setLoading(true);
        try {
            const logged = await login(credentials.login, credentials.password, statut);
            navigate(logged?.is_client_portal ? '/portal' : '/');
        } catch (err) {
            setError(
                err.response?.data?.message
                || err.response?.data?.errors?.login?.[0]
                || err.response?.data?.errors?.statut?.[0]
                || err.response?.data?.errors?.password?.[0]
                || 'Identifiants incorrects'
            );
        } finally {
            hiddenLoginRef.current.value = '';
            hiddenPasswordRef.current.value = '';
            setLoading(false);
        }
    };

    const loginMasked = !showLogin;
    const loginInputType = TEXT_SECURITY_SUPPORTED || showLogin ? 'text' : 'password';

    return (
        <div className="relative min-h-[100dvh] flex flex-col overflow-x-hidden bg-slate-950">
            {/* Arrière-plan verrouillé (fixe) : ne défile pas avec le contenu */}
            <div
                className="fixed inset-0 z-0 bg-cover bg-bottom bg-no-repeat lg:hidden"
                style={{ backgroundImage: "url('/images/login-bg-pro-mobile.jpg')" }}
            />
            <div
                className="fixed inset-0 z-0 bg-cover bg-right bg-no-repeat hidden lg:block"
                style={{ backgroundImage: "url('/images/login-bg-pro-desktop.jpg')" }}
            />
            {/* Voiles de lisibilité */}
            <div className="fixed inset-0 z-0 bg-gradient-to-b from-slate-950/70 via-slate-950/20 to-slate-950/60 lg:bg-gradient-to-r lg:from-slate-950/80 lg:via-slate-950/25 lg:to-slate-950/10" />
            <div className="fixed -top-32 -left-32 w-[28rem] h-[28rem] z-0 rounded-full bg-brand-orange/10 blur-3xl pointer-events-none" />
            <div className="fixed -bottom-40 -right-20 w-[30rem] h-[30rem] z-0 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

            <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
                {[...Array(6)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-1 h-1 rounded-full bg-brand-orange/40"
                        style={{ left: `${15 + i * 14}%`, top: `${20 + (i % 3) * 25}%` }}
                        animate={{ y: [0, -30, 0], opacity: [0.2, 0.6, 0.2], scale: [1, 1.5, 1] }}
                        transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
                    />
                ))}
            </div>

            <button
                type="button"
                onClick={togglePanel}
                aria-pressed={panelVisible}
                aria-label={panelVisible ? 'Masquer le panneau de connexion' : 'Afficher le panneau de connexion'}
                title={panelVisible ? 'Masquer le panneau de connexion' : 'Afficher le panneau de connexion'}
                className="fixed top-4 right-4 z-30 w-11 h-11 rounded-full flex items-center justify-center bg-slate-900/55 hover:bg-slate-900/75 backdrop-blur-md border border-white/25 text-white shadow-lg shadow-black/30 transition-colors"
            >
                {panelVisible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>

            <main className="relative z-10 flex-1 w-full max-w-[1500px] mx-auto flex flex-col lg:flex-row items-center justify-start lg:justify-between gap-6 sm:gap-8 px-4 sm:px-8 lg:px-14 xl:px-20 pt-10 sm:pt-14 lg:pt-8 pb-6">
                <BrandBlock compact className="lg:hidden w-full" />
                <BrandBlock className="hidden lg:block lg:flex-1" />

                <div
                    aria-hidden={!panelVisible}
                    className={`login-card-wrapper w-full max-w-[440px] sm:max-w-[460px] lg:w-[440px] lg:shrink-0 transition-[opacity,visibility,transform] duration-300 ${
                        panelVisible ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible pointer-events-none translate-y-3'
                    }`}
                >
                    <div className="login-card-border p-px rounded-3xl">
                        <div className="relative bg-slate-950/65 backdrop-blur-2xl rounded-[23px] p-5 sm:p-8 overflow-hidden login-card-glow">
                            <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-brand-orange/15 blur-3xl pointer-events-none" />
                            <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

                            <div className="relative z-[2]">
                                <div className="flex items-center gap-3.5 mb-5 sm:mb-6">
                                    <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-2xl bg-gradient-to-br from-brand-orange to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
                                        <Lock className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white leading-tight">Connexion</h2>
                                        <p className="text-slate-300/80 text-sm">Accédez à votre espace sécurisé</p>
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off" {...NO_AUTOFILL}>
                                    <input type="hidden" name="login" ref={hiddenLoginRef} defaultValue="" />
                                    <input type="hidden" name="password" ref={hiddenPasswordRef} defaultValue="" />

                                    <AnimatePresence>
                                        {error && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.97 }}
                                                className="p-2.5 rounded-xl bg-red-500/15 text-red-200 text-sm text-center border border-red-400/30"
                                            >
                                                {error}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    <div>
                                        <label htmlFor="bx-statut" className="login-label">Statut</label>
                                        <div className={`${FIELD_BASE} ${statutFocused ? FIELD_FOCUS : FIELD_IDLE}`}>
                                            <BadgeCheck className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors ${statutFocused || statut ? 'text-brand-orange' : 'text-slate-400'}`} />
                                            <select
                                                id="bx-statut"
                                                value={statut}
                                                onChange={(e) => setStatut(e.target.value)}
                                                onFocus={() => setStatutFocused(true)}
                                                onBlur={() => setStatutFocused(false)}
                                                required
                                                autoComplete="off"
                                                className={`block w-full appearance-none pl-11 pr-10 py-3 text-sm bg-transparent outline-none cursor-pointer ${
                                                    statut ? 'text-white font-medium' : 'text-slate-400'
                                                }`}
                                            >
                                                <option value="" disabled className="bg-slate-900 text-slate-400">Sélectionner un statut</option>
                                                {STATUT_OPTIONS.map((opt) => (
                                                    <option key={opt.value} value={opt.value} className="bg-slate-900 text-white">{opt.label}</option>
                                                ))}
                                            </select>
                                            <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="bx-user" className="login-label">Login</label>
                                        <div className={`${FIELD_BASE} ${loginFocused ? FIELD_FOCUS : loginValue ? 'border-white/30' : FIELD_IDLE}`}>
                                            <User className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors ${loginFocused ? 'text-brand-orange' : 'text-slate-400'}`} />
                                            <input
                                                id="bx-user"
                                                type={loginInputType}
                                                value={loginValue}
                                                onChange={(e) => setLoginValue(e.target.value)}
                                                readOnly={locked.login}
                                                onPointerDown={() => setLocked((l) => ({ ...l, login: false }))}
                                                onFocus={() => { setLocked((l) => ({ ...l, login: false })); setLoginFocused(true); }}
                                                onBlur={() => setLoginFocused(false)}
                                                placeholder="Votre login"
                                                required
                                                autoComplete={TEXT_SECURITY_SUPPORTED ? 'off' : 'new-password'}
                                                autoCorrect="off"
                                                autoCapitalize="off"
                                                spellCheck={false}
                                                {...NO_AUTOFILL}
                                                style={TEXT_SECURITY_SUPPORTED && loginMasked ? { WebkitTextSecurity: 'disc' } : undefined}
                                                className={INPUT_CLS}
                                            />
                                            <RevealButton visible={showLogin} onToggle={() => setShowLogin((v) => !v)} label="le login" />
                                        </div>
                                    </div>

                                    <PasswordField
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        showPassword={showPassword}
                                        onToggle={() => setShowPassword((v) => !v)}
                                        locked={locked.password}
                                        onUnlock={() => setLocked((l) => ({ ...l, password: false }))}
                                        label="Mot de passe"
                                        placeholder="Votre mot de passe"
                                    />

                                    <div className="flex justify-end text-sm">
                                        <button type="button" className="text-orange-300 hover:text-brand-orange text-sm font-medium hover:underline underline-offset-2 transition-colors">
                                            Mot de passe oublié ?
                                        </button>
                                    </div>

                                    <motion.button
                                        type="submit"
                                        disabled={loading}
                                        whileHover={{ scale: loading ? 1 : 1.015 }}
                                        whileTap={{ scale: loading ? 1 : 0.98 }}
                                        className="relative w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-orange to-orange-600 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-orange-600/30 hover:shadow-orange-500/50 overflow-hidden group transition-shadow"
                                    >
                                        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                                        <span className="relative flex items-center gap-2">
                                            {loading ? (
                                                <>
                                                    <motion.span
                                                        animate={{ rotate: 360 }}
                                                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                                                    />
                                                    Connexion...
                                                </>
                                            ) : (
                                                <>Se connecter <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>
                                            )}
                                        </span>
                                    </motion.button>
                                </form>

                                <div className="mt-5 flex items-center gap-2 p-3 rounded-xl bg-white/[0.05] text-xs text-slate-300 border border-white/10">
                                    <Shield className="w-4 h-4 text-brand-orange shrink-0" />
                                    Connexion sécurisée — vos données sont protégées.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="relative z-10 py-4 px-6 text-center">
                <p className="text-xs text-white/50 tracking-wide">
                    Créé par{' '}
                    <span className="text-brand-orange font-bold tracking-wider">A2SPRO</span>
                    <span className="mx-2 text-white/30">—</span>
                    <span className="text-white/70 font-semibold">A2S</span>
                    <span className="mx-2 text-white/30">|</span>
                    Tous droits réservés
                </p>
            </footer>
        </div>
    );
}
