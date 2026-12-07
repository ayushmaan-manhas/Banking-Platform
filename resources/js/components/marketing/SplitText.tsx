import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { EASE_OUT } from './motion';

type Part = { text: string; className?: string };

/**
 * Headline that rises in word by word from behind a mask. Screen readers get the plain
 * sentence through aria-label; the animated word spans are hidden from them.
 */
export function SplitText({
    lines,
    as: Tag = 'h1',
    className,
    delay = 0,
    stagger = 0.07,
}: {
    lines: Part[][];
    as?: 'h1' | 'h2' | 'h3' | 'p';
    className?: string;
    delay?: number;
    stagger?: number;
}) {
    const label = lines.map((line) => line.map((part) => part.text).join(' ')).join(' ');
    let index = 0;

    return (
        <Tag className={className} aria-label={label}>
            {lines.map((line, li) => (
                <span key={li} aria-hidden className="block">
                    {line.flatMap((part, pi) =>
                        part.text
                            .split(' ')
                            .filter(Boolean)
                            .map((word, wi) => {
                                const i = index++;
                                return (
                                    <span key={`${pi}-${wi}`} className="-mb-[0.14em] mr-[0.24em] inline-block overflow-hidden pb-[0.14em] align-top last:mr-0">
                                        <motion.span
                                            className={cn('inline-block will-change-transform', part.className)}
                                            initial={{ y: '110%', rotate: 5, opacity: 0 }}
                                            whileInView={{ y: '0%', rotate: 0, opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.95, delay: delay + i * stagger, ease: EASE_OUT }}
                                        >
                                            {word}
                                        </motion.span>
                                    </span>
                                );
                            }),
                    )}
                </span>
            ))}
        </Tag>
    );
}
