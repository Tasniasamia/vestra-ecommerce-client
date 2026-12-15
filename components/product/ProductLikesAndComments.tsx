"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Loader2, MessageSquare, Pencil, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/hooks/api/use-auth";
import {
  useCreateComment,
  useDeleteComment,
  useProductComments,
  useProductLikes,
  useToggleProductLike,
  useUpdateComment,
} from "@/hooks/api/use-catalog";
import { getApiErrorMessage } from "@/lib/api/client";

interface ProductLikesAndCommentsProps {
  productIdOrSlug: number | string;
  initialLikesCount?: number;
}

export default function ProductLikesAndComments({
  productIdOrSlug,
  initialLikesCount = 0,
}: ProductLikesAndCommentsProps) {
  const { data: meData } = useMe();
  const me = meData?.user ?? null;
  const [page, setPage] = useState(1);
  const [newComment, setNewComment] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  const { data: likeStatus } = useProductLikes(productIdOrSlug);
  const toggleLikeMutation = useToggleProductLike(productIdOrSlug);

  const { data: commentsData, isLoading: commentsLoading } = useProductComments(
    productIdOrSlug,
    page,
    8,
  );
  const createCommentMutation = useCreateComment(productIdOrSlug);
  const updateCommentMutation = useUpdateComment();
  const deleteCommentMutation = useDeleteComment();

  const likesCount = likeStatus?.likesCount ?? initialLikesCount;
  const isLiked = likeStatus?.isLiked ?? false;
  const comments = commentsData?.comments ?? [];
  const pagination = commentsData?.pagination;

  const handleToggleLike = () => {
    if (!me) {
      toast.info("Please sign in to like this product.");
      return;
    }
    toggleLikeMutation.mutate(isLiked, {
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleCreateComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) {
      toast.info("Please sign in to post a comment.");
      return;
    }
    const text = newComment.trim();
    if (!text) return;

    createCommentMutation.mutate(text, {
      onSuccess: () => {
        setNewComment("");
        setPage(1);
        toast.success("Comment posted.");
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleSaveEdit = (id: number) => {
    const text = editingText.trim();
    if (!text) return;
    updateCommentMutation.mutate(
      { id, content: text },
      {
        onSuccess: () => {
          setEditingId(null);
          setEditingText("");
          toast.success("Comment updated.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleDeleteComment = (id: number) => {
    if (!window.confirm("Delete this comment?")) return;
    deleteCommentMutation.mutate(id, {
      onSuccess: () => toast.success("Comment deleted."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <section
      aria-label="Likes and Reviews"
      className="mt-16 border-t border-border pt-12"
    >
      {/* Top Bar: Like Button + Comment Counter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
            Community Feedback
          </p>
          <h2 className="mt-1 text-2xl font-medium tracking-tight text-ink">
            Likes & Comments
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={toggleLikeMutation.isPending}
            className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition ${
              isLiked
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-border bg-white text-ink hover:border-ink"
            }`}
          >
            <Heart
              className={`h-4 w-4 transition ${
                isLiked ? "fill-rose-500 text-rose-500" : "text-ink"
              }`}
            />
            <span>{isLiked ? "Liked" : "Like"}</span>
            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs tabular-nums">
              {likesCount}
            </span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-nav px-4 py-2.5 text-sm text-muted">
            <MessageSquare className="h-4 w-4 text-ink" />
            <span>{pagination?.total ?? comments.length} Comments</span>
          </div>
        </div>
      </div>

      {/* Comment Composer */}
      <div className="mt-8 rounded-2xl border border-border bg-white p-5 shadow-xs">
        {me ? (
          <form onSubmit={handleCreateComment} className="space-y-3">
            <label className="block text-xs font-semibold tracking-wider text-muted uppercase">
              Add a comment as {me.full_name}
            </label>
            <textarea
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={2000}
              placeholder="Share your thoughts on fit, fabric, or styling..."
              className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-4 py-3 text-sm text-ink outline-none focus:border-ink focus:bg-white"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted">{newComment.length}/2000</span>
              <button
                type="submit"
                disabled={createCommentMutation.isPending || !newComment.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-medium tracking-wider text-white uppercase transition hover:opacity-90 disabled:opacity-50"
              >
                {createCommentMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Post Comment
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>Sign in to like this piece or leave a comment.</span>
            <Link
              href="/login"
              className="rounded-full bg-ink px-4 py-2 text-xs font-medium tracking-wider text-white uppercase"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>

      {/* Comments List */}
      <div className="mt-6 space-y-4">
        {commentsLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-nav/60 py-10 text-center text-sm text-muted">
            No comments yet. Be the first to share your thoughts.
          </div>
        ) : (
          comments.map((comment) => {
            const isOwner = me?.id === comment.author.id;
            const canDelete = isOwner || me?.role === "admin";
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="rounded-2xl border border-border bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {comment.author.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={comment.author.avatar_url}
                        alt={comment.author.full_name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                        {comment.author.full_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-ink">
                          {comment.author.full_name}
                        </span>
                        {comment.author.role === "admin" && (
                          <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-ink uppercase">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted">
                        {new Date(comment.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  {(isOwner || canDelete) && !isEditing && (
                    <div className="flex items-center gap-1">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditingText(comment.content);
                          }}
                          title="Edit comment"
                          className="rounded-lg p-1.5 text-muted hover:bg-[#F1F5F8] hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment.id)}
                          title="Delete comment"
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-muted"
                      >
                        <X className="h-3 w-3" /> Cancel
                      </button>
                      <button
                        type="button"
                        disabled={updateCommentMutation.isPending}
                        onClick={() => handleSaveEdit(comment.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        {updateCommentMutation.isPending && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink/90">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-border bg-white px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-border bg-white px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
