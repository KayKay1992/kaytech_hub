import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';
import MarkdownContent from '../components/common/MarkdownContent';
import NewsletterSignup from '../components/common/NewsletterSignup';
import { postSummary, normalizeLineBreaks, stripMarkdown } from '../utils/blogMarkdown';

// Section headings fade/slide up as they scroll in (Reveal already falls back
// to a static element under prefers-reduced-motion). `node` is react-markdown's
// AST node — strip it so it isn't forwarded to the DOM.
const blogComponents = {
  h2: ({ node, ...props }) => <Reveal as="h2" {...props} />,
  h3: ({ node, ...props }) => <Reveal as="h3" {...props} />,
};

export default function BlogDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/blog/${id}`)
      .then((res) => setPost(res.data.post))
      .catch((err) => setError(err.response?.data?.message || 'Post not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <section className="section coming-soon"><p>Loading...</p></section>;
  }

  if (error || !post) {
    return (
      <section className="section coming-soon">
        <h1>Post not found</h1>
        <p>{error || "We couldn't find that post."}</p>
        <Link to="/blog" className="btn btn--primary">Back to Blog</Link>
      </section>
    );
  }

  const metaDescription = postSummary(post, 160);
  const readMinutes = Math.max(1, Math.round(stripMarkdown(post.content).split(' ').length / 200));

  return (
    <section className="section">
      <SEO title={post.title} description={metaDescription} image={post.image_url} type="article" />
      <Reveal as="div" className="course-hero">
        <div className="course-hero__image-wrap">
          {post.image_url ? (
            <img src={post.image_url} alt={post.title} className="course-hero__image" />
          ) : (
            <div className="course-hero__image course-hero__image--placeholder" />
          )}
        </div>

        <div className="course-hero__body">
          <Link to="/blog" className="btn btn--ghost course-detail__back">&larr; All Posts</Link>

          <span className="blog-post__eyebrow">{`// blog · ${readMinutes} min read`}</span>
          <h1 className="course-hero__title blog-post__title">{post.title}</h1>
          <p className="payments-muted">
            {post.author_id?.name || 'KayTech Hub'} · {new Date(post.published_at).toLocaleDateString()}
          </p>
        </div>
      </Reveal>

      <div className="course-layout">
        <div className="course-layout__main">
          <div className="course-section blog-post__body">
            <MarkdownContent className="blog-prose" components={blogComponents}>
              {normalizeLineBreaks(post.content)}
            </MarkdownContent>
          </div>
          <Reveal as="div" className="blog-post__newsletter">
            <NewsletterSignup
              source="blog"
              variant="card"
              heading="Enjoyed this post?"
              text="Get new articles, course intakes and events from KayTech Hub in your inbox. No spam."
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
