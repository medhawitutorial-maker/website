import React, { useState } from 'react';
import { Play, Youtube, X, Sparkles } from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeThumbnail } from '../lib/mediaUtils';

export default function FreeVideosSection({ videos, isAdmin, onOpenAdmin }) {
  const [activeVideo, setActiveVideo] = useState(null);

  return (
    <section id="free-videos" className="section">
      <div className="container">
        <div className="section-head center">
          <span className="section-tag">
            <Youtube size={14} />
            Free YouTube Demo Classes
          </span>
          <h2>Watch Free Lectures by CK Jha Sir</h2>
          <p>
            Sample our Digital Board teaching style for SSC, Bank, Railway, Defence &amp; State
            Exams before joining any paid batch.
          </p>
        </div>

        {videos.length === 0 ? (
          <div className="empty-lms-card">
            <Youtube size={34} />
            <h4>Free Demo Videos Coming Soon</h4>
            <p>
              CK Jha Sir can add any YouTube lecture link directly from the Admin Panel — it will
              appear here instantly for all students.
            </p>
            {isAdmin && (
              <button type="button" className="btn btn-saffron btn-sm" onClick={onOpenAdmin}>
                <Sparkles size={15} />
                Add Free YouTube Video
              </button>
            )}
          </div>
        ) : (
          <div className="free-videos-grid">
            {videos.map((vid) => {
              const thumb = getYouTubeThumbnail(vid.youtubeUrl);
              return (
                <article key={vid.id} className="free-video-card">
                  <button
                    type="button"
                    className="video-thumb-btn"
                    onClick={() => setActiveVideo(vid)}
                    aria-label={`Play ${vid.title}`}
                  >
                    {thumb ? (
                      <img src={thumb} alt={vid.title} loading="lazy" />
                    ) : (
                      <div className="thumb-fallback">
                        <Youtube size={36} />
                      </div>
                    )}
                    <div className="thumb-play-overlay">
                      <span className="play-circle">
                        <Play size={22} fill="currentColor" />
                      </span>
                    </div>
                    <span className="free-badge-pill">FREE</span>
                  </button>

                  <div className="free-video-body">
                    <div className="video-meta-tag">{vid.subject || 'Competition Class'}</div>
                    <h3>{vid.title}</h3>
                    {vid.description && <p>{vid.description}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {activeVideo && (
        <div
          className="lms-modal-backdrop"
          onClick={() => setActiveVideo(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="lms-modal-card video-player-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lms-modal-close"
              onClick={() => setActiveVideo(null)}
              aria-label="Close video"
            >
              <X size={19} />
            </button>
            <div className="yt-modal-header">
              <span className="free-badge-pill inline">FREE YOUTUBE LECTURE</span>
              <h3>{activeVideo.title}</h3>
            </div>
            <div className="responsive-embed-wrap">
              <iframe
                src={getYouTubeEmbedUrl(activeVideo.youtubeUrl)}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
