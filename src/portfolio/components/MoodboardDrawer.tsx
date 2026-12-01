import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Heart, Trash2, X } from 'lucide-react';
import type { WorkItem } from '@/types/site';
import { getImmediateThumb } from '@/lib/media';
import { SmartMediaThumb } from './SmartMediaThumb';

interface MoodboardDrawerProps {
  shortlistedItems: Array<{ item: WorkItem; globalIndex: number }>;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAttachToInquiry: () => void;
  onOpenProject: (globalIndex: number) => void;
}

export const MoodboardDrawer: React.FC<MoodboardDrawerProps> = ({
  shortlistedItems,
  onRemove,
  onClear,
  onAttachToInquiry,
  onOpenProject,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (shortlistedItems.length === 0) return null;

  return (
    <div className="fixed right-5 bottom-5 z-[96] flex flex-col items-end gap-2.5">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-80 overflow-hidden rounded-2xl border border-white/16 bg-[#111116]/96 p-4 text-[#f5f4f0] shadow-2xl backdrop-blur-2xl sm:w-88"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <span className="font-mono-tech text-[9.5px] tracking-[0.18em] text-[#e8c07d] uppercase">
                  Client Reference Board
                </span>
                <h3 className="font-display m-0 text-sm font-bold text-white">
                  Saved Moodboard ({shortlistedItems.length})
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onClear}
                  title="Clear all saved projects"
                  className="rounded-lg p-1 text-[#8c8a84] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Minimize moodboard"
                  className="rounded-lg p-1 text-[#8c8a84] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
              {shortlistedItems.map(({ item, globalIndex }) => {
                const thumb = getImmediateThumb(item);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#0a0a0e] p-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProject(globalIndex)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-black">
                        <SmartMediaThumb
                          src={thumb.thumbUrl}
                          vimeoSource={thumb.vimeoSource}
                          alt={item.title}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display m-0 truncate text-xs font-bold text-white">
                          {item.title}
                        </p>
                        <span className="font-mono-tech text-[9.5px] text-[#e8c07d] uppercase">
                          {item.category}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-lg p-1.5 text-[#8c8a84] hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                onAttachToInquiry();
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e8c07d] py-2.5 text-[11px] font-bold tracking-[0.08em] text-[#0a0a0b] uppercase transition-opacity hover:opacity-90"
            >
              <span>Attach to Shoot Inquiry</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-2 rounded-full border border-[#e8c07d]/60 bg-[#111116]/95 px-4 py-2.5 text-xs font-semibold text-[#f5f4f0] shadow-2xl backdrop-blur-xl transition-colors hover:border-[#e8c07d]"
      >
        <Heart className="h-3.5 w-3.5 fill-[#e8c07d] text-[#e8c07d]" />
        <span>Moodboard</span>
        <span className="font-mono-tech rounded-full bg-[#e8c07d] px-2 py-0.5 text-[10px] font-bold text-[#0a0a0b]">
          {shortlistedItems.length}
        </span>
      </motion.button>
    </div>
  );
};
