import React, { useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { fetchVimeoMeta, VIDEO_PLACEHOLDER } from '@/lib/media';

interface SmartMediaThumbProps {
  src: string;
  vimeoSource?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export const SmartMediaThumb: React.FC<SmartMediaThumbProps> = ({
  src,
  vimeoSource,
  alt,
  className,
  priority = false,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src || VIDEO_PLACEHOLDER);
  const [fallbackUrl, setFallbackUrl] = useState<string>('');
  const [loaded, setLoaded] = useState<boolean>(false);
  const imgNodeRef = useRef<HTMLImageElement | null>(null);

  const setImgRef = useCallback((node: HTMLImageElement | null) => {
    imgNodeRef.current = node;
    if (node && node.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const targetSrc = src || VIDEO_PLACEHOLDER;
    setResolvedSrc((prev) => {
      if (prev !== targetSrc) setLoaded(false);
      return targetSrc;
    });
    setFallbackUrl('');

    if (vimeoSource) {
      fetchVimeoMeta(vimeoSource).then((meta) => {
        if (!active || !meta?.thumb) return;
        setFallbackUrl(meta.fallbackThumb || '');
        setLoaded(false);
        setResolvedSrc(meta.thumb);
      });
    } else {
      // Check immediately if already cached/decoded in browser memory (e.g. <link rel="preload">)
      requestAnimationFrame(() => {
        const node = imgNodeRef.current;
        if (active && node && node.complete && node.naturalWidth > 0) {
          setLoaded(true);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [src, vimeoSource]);

  const isPlaceholder = resolvedSrc.startsWith('data:image/svg+xml');

  return (
    <div
      className={clsx(
        'relative h-full w-full overflow-hidden',
        !loaded && !isPlaceholder && 'img-skeleton',
      )}
    >
      <img
        ref={setImgRef}
        src={resolvedSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (fallbackUrl && resolvedSrc !== fallbackUrl) {
            setResolvedSrc(fallbackUrl);
          } else {
            setResolvedSrc(VIDEO_PLACEHOLDER);
            setLoaded(true);
          }
        }}
        className={clsx(
          'h-full w-full object-cover transition-opacity duration-500',
          loaded || isPlaceholder ? 'opacity-100' : 'opacity-0',
          className,
        )}
      />
    </div>
  );
};
