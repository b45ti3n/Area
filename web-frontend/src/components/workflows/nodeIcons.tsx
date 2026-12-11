import type { ReactNode } from 'react';
import type { WorkflowNode } from '../../workflows';

/** A 24×24 stroke icon, drawn in `currentColor`. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      {children}
    </svg>
  );
}

const MailIcon = () => (
  <Icon>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </Icon>
);

const ChatIcon = () => (
  <Icon>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </Icon>
);

const ClockIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </Icon>
);

const BranchIcon = () => (
  <Icon>
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="9" r="3" />
    <path d="M6 9v6" />
    <path d="M18 12a6 6 0 0 1-6 6H9" />
  </Icon>
);

const ZapIcon = () => (
  <Icon>
    <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
  </Icon>
);

const BoxIcon = () => (
  <Icon>
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" />
    <path d="M12 22V12" />
  </Icon>
);

const PlusIcon = () => (
  <Icon>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Icon>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4.5">
    <circle cx="10" cy="10" r="10" fill="currentColor" />
    <path
      d="m6 10.5 2.5 2.5L14 7.5"
      fill="none"
      stroke="var(--color-flow-node)"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** How a node looks on the canvas: its icon and the hue of its tile. */
interface NodeLook {
  icon: ReactNode;
  /** Any CSS colour. The tile is a translucent wash of it. */
  color: string;
}

/** Known services. Unknown ones still get a neutral tile, so new services work unchanged. */
const services: Record<string, NodeLook> = {
  gmail: { icon: <MailIcon />, color: '#f472b6' },
  discord: { icon: <ChatIcon />, color: '#34d399' },
  timer: { icon: <ClockIcon />, color: '#fb923c' },
};

function nodeLook(node: WorkflowNode): NodeLook {
  if (node.type === 'condition')
    return { icon: <BranchIcon />, color: '#a78bfa' };
  if (!node.service)
    return {
      icon: node.type === 'trigger' ? <ZapIcon /> : <PlusIcon />,
      color: '#9ca3af',
    };
  return services[node.service] ?? { icon: <BoxIcon />, color: '#60a5fa' };
}

/** The icon tile of a node, coloured after its kind and its service. */
export function NodeTile({ node }: { node: WorkflowNode }) {
  const { icon, color } = nodeLook(node);
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-md"
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)`,
      }}
    >
      {icon}
    </span>
  );
}
