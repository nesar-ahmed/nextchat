import { ASSET_URL } from '@/lib/api';
import { avatarColor, cn, initials } from '@/lib/utils';

interface AvatarProps {
  name: string;
  avatar?: string;
  size?: number;
  className?: string;
}

export function Avatar({ name, avatar, size = 40, className }: AvatarProps) {
  if (avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`${ASSET_URL}/avatars/${encodeURIComponent(avatar)}`}
        alt=""
        width={size}
        height={size}
        className={cn('shrink-0 rounded-full object-cover shadow-sm', className)}
        style={{ width: size, height: size }}
        aria-hidden
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white shadow-sm',
        avatarColor(name),
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
