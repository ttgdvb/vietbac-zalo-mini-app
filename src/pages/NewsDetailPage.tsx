import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Page } from 'zmp-ui';
import Header from '@/components/Header';
import {
  fetchWebsiteArticle,
  formatPostDate,
  useWebsitePosts,
} from '@/features/home/website-posts';

/** A news post of the center's website, read inside the Mini App (no link out). */
export default function NewsDetailPage() {
  const [params] = useSearchParams();
  const id = params.get('id') ?? '';
  const validId = /^\d+$/.test(id);
  const listed = useWebsitePosts().data?.find((post) => post.id === id);
  const article = useQuery({
    queryKey: ['home', 'website-article', id],
    queryFn: () => fetchWebsiteArticle(id),
    enabled: validId,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const title = article.data?.title || listed?.title;
  const date = article.data?.date ?? listed?.date;
  const cover = article.data ? article.data.cover : listed?.thumb;

  return (
    <Page className="bg-white">
      <Header variant="back" title="Tin tức" />
      <article className="px-4 pb-10 pt-4">
        {title && <h1 className="text-xl font-semibold leading-snug text-primary">{title}</h1>}
        {date && <p className="mt-2 text-body-sm text-meta">{formatPostDate(date)}</p>}
        {cover && (
          <img src={cover} alt="" className="mt-4 block h-auto w-full rounded-lg bg-[#f0f0f0]" />
        )}
        {!validId ? (
          <p role="alert" className="mt-4 text-body-md text-meta">
            Không tìm thấy bài viết.
          </p>
        ) : article.isPending ? (
          <div aria-hidden="true" className="mt-5 space-y-3 animate-pulse">
            <div className="h-4 rounded bg-[#f0f0f0]" />
            <div className="h-4 rounded bg-[#f0f0f0]" />
            <div className="h-4 w-2/3 rounded bg-[#f0f0f0]" />
          </div>
        ) : article.isError ? (
          <div role="alert" className="mt-5 space-y-3 text-body-md">
            <p>Chưa tải được nội dung bài viết. Vui lòng thử lại.</p>
            <button
              type="button"
              className="min-h-11 rounded-xl border border-divider px-4 font-medium text-brand"
              onClick={() => void article.refetch()}
            >
              Tải lại
            </button>
          </div>
        ) : (
          <div
            className="article-body mt-5"
            // Sanitized in fetchWebsiteArticle: only text, headings, lists and https images remain.
            dangerouslySetInnerHTML={{ __html: article.data.html }}
          />
        )}
      </article>
    </Page>
  );
}
