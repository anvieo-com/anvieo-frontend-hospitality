'use client';

import { usePermission } from '@/components/PermissionProvider';

// Compatibility wrapper for existing pages that use usePerm
export function usePerm(menuCode: string) {
  const { hasPermission, isMenuVisible } = usePermission();
  return {
    canCreate: hasPermission(menuCode, 'create'),
    canUpdate: hasPermission(menuCode, 'update'),
    canDelete: hasPermission(menuCode, 'delete'),
    canRead: hasPermission(menuCode, 'read'),
    canApprove: hasPermission(menuCode, 'approve'),
    canExport: hasPermission(menuCode, 'export'),
    canPrint: hasPermission(menuCode, 'print'),
    canRollback: hasPermission(menuCode, 'rollback'),
    canVoid: hasPermission(menuCode, 'void'),
    isVisible: isMenuVisible(menuCode),
  };
}

interface PermissionGateProps {
  menuCode: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGate({ menuCode, action, children, fallback = null }: PermissionGateProps) {
  const { hasPermission } = usePermission();
  if (!hasPermission(menuCode, action)) return <>{fallback}</>;
  return <>{children}</>;
}

interface ActionButtonProps {
  menuCode: string;
  action: string;
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'danger' | 'warning' | 'ghost';
  disabled?: boolean;
  style?: React.CSSProperties;
  [key: string]: any;
}

export function ActionButton({ menuCode, action, onClick, children, variant = 'primary', disabled = false, style, ...props }: ActionButtonProps) {
  const { hasPermission } = usePermission();
  if (!hasPermission(menuCode, action)) return null;

  const variants: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--brand)', color: 'white', border: 'none' },
    success: { background: '#16a34a', color: 'white', border: 'none' },
    danger: { background: '#dc2626', color: 'white', border: 'none' },
    warning: { background: '#f59e0b', color: 'white', border: 'none' },
    ghost: { background: 'white', color: 'var(--text-main)', border: '1px solid var(--border)' },
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '6px 14px',
        borderRadius: 'var(--radius)',
        fontSize: 12,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        transition: 'all 0.15s',
        ...variants[variant],
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  );
}
