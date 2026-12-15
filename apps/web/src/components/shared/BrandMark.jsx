import { useTheme } from '../../context/ThemeContext';

export function BrandMark({ light = false, compact = false }) {
  const { theme } = useTheme();
  const onDarkSurface = light || (!compact && theme === 'dark');
  const file = compact ? '/brand/logo-icon.svg' : onDarkSurface ? '/brand/logo-white.svg' : '/brand/logo.svg';
  return (
    <img
      src={`${file}?v=5`}
      alt="OMAR SURVEILLANCE"
      width={compact ? 40 : 176}
      height={compact ? 40 : 44}
      className={compact ? 'block h-10 w-10 shrink-0' : 'block h-11 w-44 max-w-full shrink-0 object-contain object-left'}
    />
  );
}
