import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'motion/react';
import { ArrowLeft, House, LayoutDashboard } from 'lucide-react';
import '../../../css/marketing.css';
import { Aurora } from '@/components/marketing/Aurora';
import { Logo } from '@/components/marketing/Logo';
import { EASE_OUT } from '@/components/marketing/motion';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';

const mirrorFade = 'linear-gradient(to bottom, rgb(0 0 0 / 0.35), transparent 70%)';

/** Rendered outside PublicLayout (catch-all route), so it brings its own logo bar. */
export default function NotFound() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const home = user ? (user.role === 'admin' ? '/admin' : '/app') : '/';

    return (
        <MotionConfig reducedMotion="user">
            <div className="noise relative isolate grid min-h-svh place-items-center overflow-hidden bg-ink-950 px-6 py-24 text-ink-100">
                <Aurora className="-z-10" />
                <div className="grid-lines absolute inset-0 -z-10" />

                <Link to="/" aria-label="BankTech home" className="absolute top-6 left-6 sm:top-8 sm:left-8">
                    <Logo />
                </Link>

                <div className="relative text-center">
                    <div className="relative inline-block select-none">
                        <motion.h1
                            initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{ duration: 1, ease: EASE_OUT }}
                            className="font-display text-[clamp(7rem,26vw,17rem)] leading-[0.85] font-bold tracking-tighter text-gradient"
                        >
                            404
                        </motion.h1>
                        {/* Mirror reflection: a flipped copy faded with a mask (works in every browser). */}
                        <motion.div
                            aria-hidden
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.6 }}
                            transition={{ delay: 0.4, duration: 1 }}
                            className="pointer-events-none absolute inset-x-0 top-full"
                            style={{ maskImage: mirrorFade, WebkitMaskImage: mirrorFade }}
                        >
                            <div className="font-display text-[clamp(7rem,26vw,17rem)] leading-[0.85] font-bold tracking-tighter text-gradient blur-[2px]" style={{ transform: 'scaleY(-1)' }}>
                                404
                            </div>
                        </motion.div>
                    </div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: EASE_OUT }} className="relative mt-[clamp(3rem,10vw,7rem)]">
                        <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">This page took a wrong turn.</h2>
                        <p className="mx-auto mt-3 max-w-md text-ink-300">The address may be mistyped, or the page has moved. Your money has not: it never leaves the ledger.</p>
                        <div className="mt-8 flex flex-wrap justify-center gap-3">
                            <ButtonLink to={home} icon={user ? <LayoutDashboard className="size-4" /> : <House className="size-4" />}>
                                {user ? 'Back to dashboard' : 'Back to home'}
                            </ButtonLink>
                            <Button variant="secondary" onClick={() => navigate(-1)} icon={<ArrowLeft className="size-4" />}>
                                Go back
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </div>
        </MotionConfig>
    );
}
