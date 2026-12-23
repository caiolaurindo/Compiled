import type { ProfileMeme } from "@/lib/stats/meme";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function MemeSlide({ stats, meme, onPlay }: SlideProps & { meme: ProfileMeme; onPlay?: () => void }) {
  return (
    <SlideFrame theme="dark" className={s.meme} label="Seu meme do ano" texture>
      <p className={s.archLabel}>Seu meme do ano</p>
      <div className={s.memeCard}>
        <div className={s.memeAvatar} aria-hidden="true">
          {stats.login.slice(0, 2).toUpperCase()}
          {stats.avatarUrl && (
            <img src={stats.avatarUrl} alt="" onError={event => { event.currentTarget.hidden = true; }} />
          )}
        </div>
        <a className={s.memeProfile} href={`https://github.com/${encodeURIComponent(stats.login)}`} target="_blank" rel="noopener noreferrer">
          @{stats.login}
        </a>
        <h2 className={s.memeTitle}>{meme.title}</h2>
        <p className={s.memeDescription}>{meme.description}</p>
      </div>
      {onPlay && <button type="button" className={s.button} onClick={onPlay}>Ouvir meme</button>}
    </SlideFrame>
  );
}
