import { Badge, type Tone } from '@/components/ui/Badge';

const TONE: Record<string, Tone> = { urgent: 'danger', high: 'warning', normal: 'neutral', low: 'info' };

export function PriorityBadge({ priority }: { priority: string }) {
    return (
        <Badge tone={TONE[priority] ?? 'neutral'} dot={priority === 'urgent' || priority === 'high'}>
            {priority.charAt(0).toUpperCase() + priority.slice(1)}
        </Badge>
    );
}
