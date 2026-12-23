import SiteLink from './SiteLink'
import { SiteFooter } from './SiteChrome'
import {portalCopy} from './portalCopy'
import Arrow from './Arrow'
import { useState } from 'react'
import type { CSSProperties, MouseEvent, RefObject } from 'react'
import { messages, readingPath } from './i18n'
import { fieldNotesPath, wallpapersPath, forestNavigation } from './forestPaths'
import ControlText from './ControlText'
import HomeExperiences, { DiscoveryEntry } from './HomeExperiences'
import type { Locale } from './i18n'
import { wallpaperDesigns, wallpaperAsset, wallpaperLabels } from './wallpapers'
export type NoteState = 'unseen' | 'discovered' | 'collected'
type Props = {
  locale: Locale; plane?: CSSProperties; hotspot?: RefObject<HTMLButtonElement | null>;
  inactive?: boolean; intro?: boolean; imageFailed?: boolean; noteState?: NoteState; paused?: boolean;
  onPortal?:(event:MouseEvent<HTMLElement>)=>void; onDiscovery?: (event: MouseEvent<HTMLButtonElement>) => void; onReturn?: () => void; onPause?: () => void;
  cinemaErrors?: { understory: boolean; breathing: boolean }; onRetryCinema?: (name: 'understory' | 'breathing') => void;
  inspectEvents?: { onMouseEnter: () => void; onMouseLeave: () => void; onFocus: () => void; onBlur: () => void };
}
export default function Story({ locale, plane, hotspot, inactive = false, intro = false, imageFailed = false, noteState = 'unseen', paused = false, cinemaErrors, onRetryCinema, onPortal, onDiscovery, onReturn, onPause, inspectEvents }: Props) {
  const t = messages[locale]
  const [downloadHint, setDownloadHint] = useState(false)
  return <>    <main inert={inactive}>
      <section id="forest" tabIndex={-1} className="hero" data-scene="forest" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="label title-enter">{t.heroLabel}</p><h1 id="hero-title" className="wordmark" aria-label="pie.pe"><span>pie</span><span className="wordmark-period">.</span><span>pe</span></h1><p className="hero-deck title-enter">{t.heroThought}</p></div>
        <div className="hero-hotspot-plane" style={plane}>
          {/* Pointer-only: the labelled invitation beside it is the one keyboard and screen-reader control. */}
          <button className="fungus-hit" disabled={intro} onClick={onDiscovery} tabIndex={-1} aria-hidden="true" {...inspectEvents} />
          <button ref={hotspot} className="fungus-annotation" disabled={intro} onClick={onDiscovery} aria-label={t.closer} aria-haspopup="dialog" {...inspectEvents}><span className="annotation-cross" aria-hidden="true">+</span><span>{t.lookCloser} <span aria-hidden="true"><Arrow direction="diagonal" /></span></span></button>
        </div>
        <div className="hero-foot title-enter"><DiscoveryEntry locale={locale} onPortal={onPortal} inactive={intro}/><p className="hero-word-meaning"><span lang="lv">piepe</span><span className="foot-rule" />{t.wordMeaning}</p><SiteLink className="scroll-cue" href="#understory">{t.follow} <span aria-hidden="true"><Arrow direction="down" /></span></SiteLink><span className="edition">{t.edition}</span></div>
        {imageFailed && <p className="media-note">{t.imageError} <button onClick={onDiscovery}>{t.openEncounter}</button>.</p>}
      </section>
      <section id="understory" className="chapter bark-chapter cinematic-chapter" data-scene="understory" aria-labelledby="bark-title">
        <div className="cinema-content">
        <div className="chapter-label"><span className="label">{t.beneathLabel}</span><span className="chapter-line" /></div>
        <div className="bark-copy"><h2 id="bark-title">{t.beneathTitle}<br /><em>{t.beneathEm}</em></h2><p className="chapter-body">{t.beneathBody}</p><SiteLink className="line-link" href="#encounter">{t.continueJourney} <span aria-hidden="true"><Arrow direction="down" /></span></SiteLink>
          <div className="cinema-controls">{!paused && cinemaErrors?.understory ? <button className="text-button cinema-pause" onClick={() => onRetryCinema?.('understory')}><ControlText>{t.retryFilm}</ControlText></button> : <button className="text-button cinema-pause" onClick={onPause}><ControlText>{paused ? t.resumeFilm : t.pauseFilm}</ControlText></button>}</div>
        </div>
        <span className="depth-coordinate" aria-hidden="true">{t.depth}</span>
        </div>
      </section>
      <section id="encounter" className="chapter encounter-chapter" data-scene="encounter" aria-labelledby="encounter-title">
        <div className="chapter-label"><span className="label">{t.encounterLabel}</span><span className="chapter-line" /></div>
        <div className="encounter-copy"><p className="label warm-label">{t.small}</p><h2 id="encounter-title">{t.encounterTitle}<br /><em>{t.encounterEm}</em></h2><p className="chapter-body">{portalCopy[locale].lead}</p><button className="portal-entry" data-portal-entry onClick={onPortal} aria-haspopup="dialog"><span className="portal-entry-preview"><img data-portal-preview src="/images/portal/threshold-480.webp" srcSet="/images/portal/threshold-480.webp 480w, /images/portal/threshold-960.webp 960w" sizes="(max-width:699px) calc(100vw - 48px), 330px" alt="" width="1672" height="941" loading="lazy" decoding="async" /></span><span className="portal-entry-label">{portalCopy[locale].entry} <span aria-hidden="true"><Arrow direction="diagonal" /></span></span></button><p className="encounter-status" aria-live="polite" aria-atomic="true" data-note-state={noteState}>{noteState === 'collected' ? t.collectedShort : noteState === 'discovered' ? t.discoveredShort : t.waiting}</p></div>
      </section>
      <section id="fungus-facts" className="fungus-facts" aria-labelledby="facts-title">
        <div className="facts-spread">
          <div className="facts-intro"><p className="label">pie.pe</p><h2 id="facts-title">{t.factsTitle}</h2><p>{t.factsIntro}</p></div>
          <div className="facts-context"><p>{t.factsDefinition}</p><p>{t.factsContext}</p><div className="facts-links"><SiteLink className="line-link" href={readingPath(locale)}>{t.readGuide} <span aria-hidden="true"><Arrow direction="diagonal" /></span></SiteLink><SiteLink className="line-link" href={fieldNotesPath(locale)}>{forestNavigation[locale].notes} <span aria-hidden="true"><Arrow direction="diagonal" /></span></SiteLink></div></div>
        </div>
        <HomeExperiences key={locale} locale={locale}/><div className="fact-observations">{t.facts.map(fact => <article key={fact.title}><h3>{fact.title}</h3><p>{fact.text}</p></article>)}</div>
        <div className="facts-close">
          <details className="fungus-vocabulary"><summary>{t.glossaryTitle}</summary><dl>{t.glossary.map(entry => <div key={entry.term}><dt>{entry.term}</dt><dd>{entry.definition}</dd></div>)}</dl><p className="vocabulary-note">{t.glossaryObservation}</p></details>
          <div><p className="art-note">{t.artNote}</p>
            <div className="fact-sources"><span>{t.sources}</span><SiteLink href="https://www.woodlandtrust.org.uk/blog/bracket-fungi-identification/">Woodland Trust <Arrow /></SiteLink><SiteLink href="https://www.mushroomexpert.com/polypores.html">MushroomExpert.com <Arrow /></SiteLink></div></div>
        </div>
      </section>
      <section id="return" className="chapter return-chapter cinematic-chapter" data-scene="return" aria-labelledby="return-title">
        <div className="cinema-content">
        <div className="return-copy"><p className="label">{t.returnLabel}</p><h2 id="return-title">{t.returnTitle}<br /><em>{t.returnEm}</em></h2><p className="return-thought">{t.returnThought}</p><button className="line-link" onClick={onReturn}>{t.returnForest} <span aria-hidden="true"><Arrow direction="up" /></span></button><SiteLink className="line-link" href="#wallpapers">{t.endingWallpapers}<span aria-hidden="true"><Arrow direction="down" /></span></SiteLink>
          <div className="cinema-controls">{!paused && cinemaErrors?.breathing ? <button className="text-button cinema-pause" onClick={() => onRetryCinema?.('breathing')}><ControlText>{t.retryFilm}</ControlText></button> : <button className="text-button cinema-pause" onClick={onPause}><ControlText>{paused ? t.resumeFilm : t.pauseFilm}</ControlText></button>}</div>
        </div>
        </div>
      </section>
      <section className="wallpapers" id="wallpapers" aria-labelledby="wallpapers-title">
        <p className="label">{t.wallpapersSub}</p><h2 id="wallpapers-title">{t.wallpapersTitle}</h2>
        <div className="wallpaper-choices">
          <article><img src="/wallpapers/previews/desktop.webp" srcSet="/wallpapers/previews/desktop.webp 800w, /wallpapers/previews/desktop-1600.webp 1600w, /wallpapers/previews/desktop-2560.webp 2560w" sizes="(max-width:699px) calc(100vw - 48px), (max-width:1100px) 60vw, 68vw" alt={t.wallpaperAltDesktop} width="800" height="450" loading="lazy" /><h3>{t.desktop}</h3><SiteLink className="line-link" href="/wallpapers/piepe-forest-desktop-5120x2880.jpg" download onClick={() => setDownloadHint(true)}>{t.download5k}<span aria-hidden="true"><Arrow direction="down" /></span></SiteLink><SiteLink className="resolution-link" href="/wallpapers/piepe-forest-desktop-3840x2160.jpg" download onClick={() => setDownloadHint(true)}>{t.download4k} · 3840 × 2160</SiteLink></article>
          <article><img src="/wallpapers/previews/mobile.webp" alt={t.wallpaperAltPhone} width="369" height="800" loading="lazy" /><h3>{t.phone}</h3><SiteLink className="line-link" href="/wallpapers/piepe-forest-mobile-1440x3120.jpg" download onClick={() => setDownloadHint(true)}>{t.downloadPhone}<span aria-hidden="true"><Arrow direction="down" /></span></SiteLink><span className="resolution-link">1440 × 3120</span></article>
        </div>
        {downloadHint && <p className="download-hint" role="status">{t.saveHint}</p>}
        <div className="wallpaper-new-designs" aria-label={wallpaperLabels[locale].newDesigns}>{wallpaperDesigns.map(design=>{
          const image=wallpaperAsset(design.id,'desktop')
          return <SiteLink key={design.id} href={`${wallpapersPath(locale)}#${design.id}`}><img src={image.preview} srcSet={`${image.preview} 800w, ${image.preview.replace('.webp','-1600.webp')} 1600w`} sizes="(max-width:699px) calc(100vw - 48px), 46vw" width={image.previewWidth} height={image.previewHeight} alt={design.desktopAlt[locale]} loading="lazy" decoding="async"/><h3>{design.title[locale]}<span aria-hidden="true"><Arrow direction="diagonal"/></span></h3></SiteLink>
        })}</div>
        <SiteLink className="line-link" href={wallpapersPath(locale)}>{forestNavigation[locale].wallpapers} <span aria-hidden="true"><Arrow direction="diagonal" /></span></SiteLink>
      </section>
    </main>
    <div className="site-footer-shell" inert={inactive}><SiteFooter locale={locale} current="home" onHome={onReturn}><button className="text-button motion-toggle" data-paused={paused} onClick={onPause}><ControlText>{paused ? t.resume : t.pause}</ControlText> <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span></button></SiteFooter></div>
</>
}
