import { useEffect, useId, useRef } from 'react';
import { BookOpen, Info, X } from 'lucide-react';
import { useLocale } from '../../lib/i18n';
import { getCardStory, getCardStoryLabels } from '../../lib/cardStories';

type StoryCard = Parameters<typeof getCardStory>[0] & { image_url?: string | null };

export function CardStoryButton({ onClick }: { onClick: () => void }) {
  const { info } = getCardStoryLabels(useLocale());
  return (
    <button type="button" onClick={onClick} aria-label={info} title={info}
      className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/70 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold active:scale-95">
      <Info size={21} />
    </button>
  );
}

export function CardStoryDialog({ card, showImage, darkMode, onClose }: {
  card: StoryCard; showImage: boolean; darkMode: boolean; onClose: () => void;
}) {
  const locale = useLocale();
  const labels = getCardStoryLabels(locale);
  const story = getCardStory(card, locale);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose(); } }}
      className={`m-auto w-[94vw] max-w-xl max-h-[88dvh] overflow-y-auto rounded-3xl border border-gold/20 p-0 shadow-2xl backdrop:bg-black/75 ${darkMode ? 'bg-ink-light text-parchment' : 'bg-white text-ink'}`}>
      <div className="p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 text-gold"><BookOpen size={22} /><span className="text-sm font-semibold">{labels.info}</span></div>
          <button type="button" autoFocus onClick={onClose} aria-label={labels.close} title={labels.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/20 hover:bg-gold/10"><X size={21} /></button>
        </div>
        {showImage && card.image_url && <img src={card.image_url} alt="" className="w-full max-h-60 object-contain rounded-2xl bg-black/10 mb-5" />}
        <h2 id={titleId} className="font-display font-semibold text-3xl mb-3">{story.title}</h2>
        <p className="text-base leading-relaxed whitespace-pre-line">{story.story}</p>
        {story.virtue && <div className="mt-5 rounded-2xl bg-gold/10 border border-gold/20 p-4"><h3 className="font-semibold text-sm mb-1">{labels.virtue}</h3><p>{story.virtue}</p></div>}
        {story.reference && <div className="mt-4"><h3 className="text-sm font-semibold opacity-70">{labels.reference}</h3><p className="font-semibold mt-1">{story.reference}</p></div>}
      </div>
    </dialog>
  );
}
