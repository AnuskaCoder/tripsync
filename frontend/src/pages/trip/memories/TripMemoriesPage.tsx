import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Images, Plus, Grid, List, Filter, Heart, MessageCircle, Download, Trash2, Share2, Calendar, MapPin, X, Loader2, Send, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { formatDateTime, cn } from '@/utils/cn';
import { mediaApi } from '@/services/mediaApi';
import type { Media, ActivityFeed, PageResponse } from '@/types';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Button, Input } from '@/components/ui';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const activityTypeIcons: Record<string, React.ReactNode> = {
  MEDIA_UPLOAD: <Images className="h-5 w-5 text-primary-600" />,
  MEDIA_LIKE: <Heart className="h-5 w-5 text-red-500" />,
  MEDIA_COMMENT: <MessageCircle className="h-5 w-5 text-green-600" />,
  EXPENSE_ADDED: <Images className="h-5 w-5 text-yellow-600" />,
  SETTLEMENT_CREATED: <MessageCircle className="h-5 w-5 text-blue-600" />,
  PAYMENT_RECORDED: <Images className="h-5 w-5 text-purple-600" />,
  DEFAULT: <Images className="h-5 w-5 text-gray-500" />,
};

export function TripMemoriesPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [showActivityFeed, setShowActivityFeed] = useState(false);
  const [activeFeedTab, setActiveFeedTab] = useState<'all' | 'media' | 'expenses' | 'settlements'>('all');
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Fetch media
  const { data: mediaData, isLoading: mediaLoading, error: mediaError, refetch: refetchMedia } = useQuery({
    queryKey: ['media', 'list', tripId],
    queryFn: () => mediaApi.getMedia(tripId!),
    enabled: !!tripId,
  });

  // Fetch activity feed
  const { data: feedData, isLoading: feedLoading } = useQuery({
    queryKey: ['media', 'activity-feed', tripId, activeFeedTab],
    queryFn: () => mediaApi.getActivityFeed(tripId!, { 
      types: activeFeedTab === 'all' ? undefined : 
             activeFeedTab === 'media' ? ['MEDIA_UPLOAD', 'MEDIA_LIKE', 'MEDIA_COMMENT'] :
             activeFeedTab === 'expenses' ? ['EXPENSE_ADDED', 'EXPENSE_UPDATED'] :
             ['SETTLEMENT_CREATED', 'SETTLEMENT_CONFIRMED', 'PAYMENT_RECORDED', 'PAYMENT_VERIFIED']
    }),
    enabled: !!tripId && showActivityFeed,
  });

  // Upload media mutation
  const uploadMutation = useMutation({
    mutationFn: ({ file, mediaId }: { file: File; mediaId: string }) => 
      mediaApi.uploadFile(tripId!, file, (progress) => {
        setUploadProgress(prev => ({ ...prev, [mediaId]: progress }));
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media', 'list', tripId] });
      queryClient.invalidateQueries({ queryKey: ['media', 'activity-feed', tripId] });
      toast.success('Media uploaded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload media');
    },
  });

  // Delete media mutation
  const deleteMutation = useMutation({
    mutationFn: (mediaId: string) => mediaApi.deleteMedia(tripId!, mediaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media', 'list', tripId] });
      toast.success('Media deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete media');
    },
  });

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: (mediaId: string) => mediaApi.toggleLike(tripId!, mediaId),
    onSuccess: (response, mediaId) => {
      queryClient.setQueryData(['media', 'list', tripId], (old: PageResponse<Media> | undefined) => {
        if (!old) return old;
        return {
          ...old,
          content: old.content.map(m => 
            m.id === mediaId ? { ...m, liked: response.liked, likesCount: response.likesCount } : m
          )
        };
      });
    },
  });

  // Comment mutations
  const addCommentMutation = useMutation({
    mutationFn: ({ mediaId, content, parentCommentId }: { mediaId: string; content: string; parentCommentId?: string }) =>
      mediaApi.addComment(tripId!, mediaId, { content, parentCommentId }),
    onSuccess: (_, { mediaId }) => {
      queryClient.invalidateQueries({ queryKey: ['media', 'comments', tripId, mediaId] });
      queryClient.invalidateQueries({ queryKey: ['media', 'list', tripId] });
      setCommentInputs(prev => ({ ...prev, [mediaId]: '' }));
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add comment');
    },
  });

  // Upload multiple files
  const handleFilesSelected = async (files: FileList) => {
    const uploadPromises = Array.from(files).map(async (file) => {
      const mediaId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      setUploadProgress(prev => ({ ...prev, [mediaId]: 0 }));
      try {
        await uploadMutation.mutateAsync({ file, mediaId });
      } catch (e) {
        // Error handled by mutation
      }
    });
    await Promise.all(uploadPromises);
  };

  const handleLike = (mediaId: string) => {
    likeMutation.mutate(mediaId);
  };

  const handleAddComment = (mediaId: string) => {
    const content = commentInputs[mediaId]?.trim();
    if (!content) return;
    addCommentMutation.mutate({ mediaId, content });
  };

  const handleDeleteMedia = (mediaId: string) => {
    if (confirm('Are you sure you want to delete this media?')) {
      deleteMutation.mutate(mediaId);
      if (selectedMedia?.id === mediaId) setSelectedMedia(null);
    }
  };

  const filteredMedia = (mediaData?.content || []).filter(m => {
    if (filter === 'photos') return m.fileType.startsWith('image/');
    if (filter === 'videos') return m.fileType.startsWith('video/');
    return true;
  });

  if (!tripId) {
    return <div className="p-4 text-red-600">No trip ID provided</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Memories</h1>
          <p className="text-navy-600 mt-1">Shared photos and videos from your trip</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setShowActivityFeed(!showActivityFeed)} aria-pressed={showActivityFeed} aria-label={showActivityFeed ? 'Hide activity feed' : 'Show activity feed'}>
            <Images className="h-5 w-5" />
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="btn-primary">
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                Upload Media
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Upload Photos & Videos</DialogTitle>
              </DialogHeader>
              <UploadDialog 
                onFilesSelected={handleFilesSelected} 
                uploadProgress={uploadProgress}
                isUploading={uploadMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2 border border-navy-200 rounded-lg p-1">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
              >
                <Grid className="h-5 w-5" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setViewMode('list')}
                aria-label="List view"
              >
                <List className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <Filter className="h-5 w-5 text-navy-400" aria-hidden="true" />
              <Select onValueChange={(value) => setFilter(value as 'all' | 'photos' | 'videos')} defaultValue={filter}>
                <SelectTrigger className="w-auto">
                  <SelectValue placeholder="All Media" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Media</SelectItem>
                  <SelectItem value="photos">Photos</SelectItem>
                  <SelectItem value="videos">Videos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Feed Sidebar */}
      {showActivityFeed && (
        <div className="lg:w-1/3 border-l border-navy-200 bg-navy-50/50">
          <div className="border-b border-navy-200">
            <nav className="flex gap-1 p-1" role="tablist">
              {[
                { id: 'all', label: 'All', icon: Images },
                { id: 'media', label: 'Media', icon: Images },
                { id: 'expenses', label: 'Expenses', icon: Images },
                { id: 'settlements', label: 'Settlements', icon: Images },
              ].map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeFeedTab === tab.id ? 'default' : 'ghost'}
                  size="sm"
                  className="flex-1 flex items-center justify-center gap-1"
                  onClick={() => setActiveFeedTab(tab.id as typeof activeFeedTab)}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </Button>
              ))}
            </nav>
          </div>
          <div className="p-4 overflow-y-auto max-h-[60vh]">
            {feedLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
              </div>
            ) : feedData?.content.length === 0 ? (
              <div className="text-center py-8 text-navy-500">
                <Images className="mx-auto h-8 w-8 mb-2" />
                <p>No activity yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {feedData?.content.map((feed) => (
                  <ActivityFeedItem key={feed.id} feed={feed} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Media Grid/List */}
      <div className={cn(
        viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'space-y-4',
        showActivityFeed && 'lg:pr-96'
      )}>
        {mediaLoading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          </div>
        ) : mediaError ? (
          <div className="col-span-full card-body text-center py-12 text-red-600">
            <Images className="mx-auto h-10 w-10 mb-3" />
            <h3 className="text-lg font-medium text-navy-900 mb-1">Failed to load media</h3>
            <Button onClick={() => refetchMedia()}>Retry</Button>
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="col-span-full card text-center py-16">
            <Images className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
            <h3 className="text-lg font-medium text-navy-900 mb-2">No memories yet</h3>
            <p className="text-navy-600 mb-6">Upload photos and videos to start building your trip album</p>
            <Button className="btn-primary" onClick={() => {}}>
              <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
              Upload Media
            </Button>
          </div>
        ) : (
          filteredMedia.map((media) => (
            <MediaCard
              key={media.id}
              media={media}
              tripId={tripId!}
              viewMode={viewMode}
              onLike={handleLike}
              onCommentClick={() => setShowComments(showComments === media.id ? null : media.id)}
              onView={() => setSelectedMedia(media)}
              onDelete={handleDeleteMedia}
              showComments={showComments === media.id}
              commentInput={commentInputs[media.id] || ''}
              onCommentInputChange={(val) => setCommentInputs(prev => ({ ...prev, [media.id]: val }))}
              onAddComment={handleAddComment}
              isLiking={likeMutation.variables === media.id}
              uploadProgress={uploadProgress[media.id]}
            />
          ))
        )}
      </div>

      {/* Media Viewer Modal */}
      {selectedMedia && (
        <MediaViewer
          media={selectedMedia}
          mediaList={filteredMedia}
          onClose={() => setSelectedMedia(null)}
        />
      )}
    </div>
  );
}

// ============================================
// SUB-COMPONENTS
// ============================================

function UploadDialog({ onFilesSelected, uploadProgress, isUploading }: { 
  onFilesSelected: (files: FileList) => void; 
  uploadProgress: Record<string, number>;
  isUploading: boolean;
}) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
  };

  return (
    <div className="space-y-4 p-4">
      <div
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center transition-colors',
          dragActive ? 'border-primary-500 bg-primary-50' : 'border-navy-200 hover:border-primary-300'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={handleFileChange}
          className="hidden"
          id="media-upload"
        />
        <label htmlFor="media-upload" className="cursor-pointer">
          <Images className="mx-auto h-12 w-12 text-navy-400 mb-4" aria-hidden="true" />
          <p className="text-navy-600 mb-2">Drag & drop photos/videos or click to browse</p>
          <p className="text-sm text-navy-400">Max 50MB per file. Images: JPEG, PNG, WebP. Videos: MP4, MOV.</p>
        </label>
      </div>

      {Object.keys(uploadProgress).length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-navy-900">Uploading...</p>
          {Object.entries(uploadProgress).map(([id, progress]) => (
            <div key={id} className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-navy-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-sm text-navy-500 w-12 text-right">{progress}%</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={isUploading}>
          Add More Files
        </Button>
        <Button onClick={() => {}} disabled={isUploading || Object.keys(uploadProgress).length === 0}>
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Uploading...
            </>
          ) : (
            'Done'
          )}
        </Button>
      </div>
    </div>
  );
}

interface MediaCardProps {
  media: Media;
  tripId: string;
  viewMode: 'grid' | 'list';
  onLike: (mediaId: string) => void;
  onCommentClick: () => void;
  onView: () => void;
  onDelete: (mediaId: string) => void;
  showComments: boolean;
  commentInput: string;
  onCommentInputChange: (val: string) => void;
  onAddComment: (mediaId: string) => void;
  isLiking: boolean;
  uploadProgress?: number;
}

function MediaCard({ 
  media, tripId, viewMode, onLike, onCommentClick, onView, onDelete, 
  showComments, commentInput, onCommentInputChange, onAddComment,
  isLiking, uploadProgress
}: MediaCardProps) {
  const isVideo = media.fileType.startsWith('video/');
  const isUploading = uploadProgress !== undefined && uploadProgress < 100;

  return (
    <div className={cn('card overflow-hidden relative group', viewMode === 'list' ? 'flex items-center' : 'flex flex-col', isUploading && 'opacity-75')}>
      <div className={cn('relative overflow-hidden cursor-pointer', viewMode === 'list' ? 'h-32 w-48 flex-shrink-0' : 'aspect-[4/3]')} onClick={onView}>
        {isVideo ? (
          <video 
            src={media.fileUrl} 
            className="w-full h-full object-cover" 
            muted 
            preload="metadata"
            poster={media.thumbnailUrl}
          />
        ) : (
          <img
            src={media.thumbnailUrl || media.fileUrl}
            alt={media.caption}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        )}
        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90">
              <svg className="h-6 w-6 text-navy-900 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
        )}
        {isUploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-4 w-48">
              <div className="h-2 bg-navy-100 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-primary-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
              </div>
              <p className="text-sm text-navy-600 text-center">Uploading... {uploadProgress}%</p>
            </div>
          </div>
        )}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="bg-white/90" aria-label="Download">
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="bg-white/90" aria-label="Share">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="bg-white/90" aria-label="Delete" onClick={(e) => { e.stopPropagation(); onDelete(media.id); }}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </div>

      {viewMode === 'grid' && (
        <div className="card-body flex-1 flex flex-col">
          <p className="text-sm text-navy-700 line-clamp-2 flex-1">{media.caption}</p>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-navy-200">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-100">
                <span className="text-xs font-medium text-primary-600">{media.uploadedByName.split(' ').map(n => n[0]).join('')}</span>
              </div>
              <span className="text-xs text-navy-500">{media.uploadedByName}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-navy-500">
              <Button
                variant="ghost"
                size="icon"
                className={cn('flex items-center gap-1 transition-colors', media.liked ? 'text-red-500' : 'hover:text-red-500')}
                onClick={(e) => { e.stopPropagation(); onLike(media.id); }}
                disabled={isLiking}
                aria-label={media.liked ? 'Unlike' : 'Like'}
                aria-pressed={media.liked}
              >
                <Heart className={cn('h-4 w-4', media.liked ? 'fill-current' : '')} aria-hidden="true" />
                <span>{media.likesCount}</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="flex items-center gap-1 hover:text-primary-600"
                onClick={(e) => { e.stopPropagation(); onCommentClick(); }}
                aria-label="View comments"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{media.commentsCount}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-navy-900">{media.caption}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-navy-500">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDateTime(media.takenAt || media.createdAt)}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {media.uploadedByName}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-navy-100 text-navy-700">
                  {isVideo ? 'Video' : 'Photo'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <Button
                variant="ghost"
                className={cn('flex items-center gap-1 transition-colors', media.liked ? 'text-red-500' : 'hover:text-red-500')}
                onClick={(e) => { e.stopPropagation(); onLike(media.id); }}
                disabled={isLiking}
              >
                <Heart className={cn('h-4 w-4', media.liked ? 'fill-current' : '')} />
                <span>{media.likesCount}</span>
              </Button>
              <Button
                variant="ghost"
                className="flex items-center gap-1 hover:text-primary-600"
                onClick={(e) => { e.stopPropagation(); onCommentClick(); }}
              >
                <MessageCircle className="h-4 w-4" />
                <span>{media.commentsCount}</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onDelete(media.id); }} aria-label="Delete">
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Comments Section */}
      {showComments && (
        <MediaComments 
          tripId={tripId!}
          mediaId={media.id}
          commentInput={commentInput}
          onCommentInputChange={onCommentInputChange}
          onAddComment={onAddComment}
        />
      )}
    </div>
  );
}

interface MediaCommentsProps {
  tripId: string;
  mediaId: string;
  commentInput: string;
  onCommentInputChange: (val: string) => void;
  onAddComment: (mediaId: string) => void;
}

function MediaComments({ tripId, mediaId, commentInput, onCommentInputChange, onAddComment }: MediaCommentsProps) {
  const { data: commentsData, isLoading } = useQuery({
    queryKey: ['media', 'comments', tripId, mediaId],
    queryFn: () => mediaApi.getComments(tripId, mediaId),
    enabled: true,
  });

  return (
    <div className="border-t border-navy-200 bg-navy-50 p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-navy-900">Comments</h4>
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
        </div>
      ) : (
        <div className="space-y-3 max-h-60 overflow-y-auto">
          {commentsData?.content.map((comment) => (
            <div key={comment.id} className="flex gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100">
                <span className="text-sm font-medium text-primary-600">{comment.userName.split(' ').map(n => n[0]).join('')}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-navy-900">{comment.userName}</p>
                <p className="text-navy-700">{comment.content}</p>
                <p className="text-xs text-navy-500">{formatDateTime(comment.createdAt)}</p>
              </div>
            </div>
          ))}
          {commentsData?.content.length === 0 && (
            <p className="text-center text-navy-500 py-4">No comments yet</p>
          )}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); onAddComment(mediaId); }} className="flex gap-2 mt-4">
        <Input
          value={commentInput}
          onChange={(e) => onCommentInputChange(e.target.value)}
          placeholder="Write a comment..."
          className="flex-1"
        />
        <Button type="submit" disabled={!commentInput.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

interface MediaViewerProps {
  media: Media;
  mediaList: Media[];
  onClose: () => void;
}

function MediaViewer({ media, mediaList, onClose }: MediaViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(mediaList.findIndex(m => m.id === media.id));

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goPrevious();
    if (e.key === 'ArrowRight') goNext();
    if (e.key === 'Escape') onClose();
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const goNext = () => setCurrentIndex((prev) => (prev + 1) % mediaList.length);
  const goPrevious = () => setCurrentIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);

  if (currentIndex < 0 || currentIndex >= mediaList.length) {
    return null;
  }

  const currentMedia = mediaList[currentIndex];
  const currentIsVideo = currentMedia.fileType.startsWith('video/');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" onClick={onClose}>
      <div className="relative max-w-5xl max-h-[90vh] w-full" onClick={e => e.stopPropagation()}>
        <Button variant="ghost" size="icon" className="absolute -top-12 right-0 bg-white/10 text-white" onClick={onClose}>
          <X className="h-6 w-6" />
        </Button>
        <Button variant="ghost" size="icon" className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 text-white" onClick={goPrevious} disabled={mediaList.length <= 1}>
          <ChevronLeft className="h-8 w-8" />
        </Button>
        <Button variant="ghost" size="icon" className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 text-white" onClick={goNext} disabled={mediaList.length <= 1}>
          <ChevronRight className="h-8 w-8" />
        </Button>

        {currentIsVideo ? (
          <video 
            src={currentMedia.fileUrl} 
            className="max-h-[80vh] max-w-full" 
            controls 
            autoPlay
            muted
          />
        ) : (
          <img 
            src={currentMedia.fileUrl} 
            alt={currentMedia.caption} 
            className="max-h-[80vh] max-w-full object-contain" 
          />
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
          <div className="max-w-3xl mx-auto">
            <p className="text-white text-lg mb-2">{currentMedia.caption}</p>
            <div className="flex items-center justify-between text-white/70 text-sm">
              <span>{currentMedia.uploadedByName}</span>
              <span>{formatDateTime(currentMedia.takenAt || currentMedia.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ActivityFeedItemProps {
  feed: ActivityFeed;
}

function ActivityFeedItem({ feed }: ActivityFeedItemProps) {
  const Icon = activityTypeIcons[feed.type] || activityTypeIcons.DEFAULT;
  
  return (
    <div className="flex gap-3 p-3 bg-white rounded-lg border border-navy-100">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-50 flex-shrink-0">
        {Icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-navy-900">{feed.message}</p>
        <p className="text-xs text-navy-500">{formatDateTime(feed.createdAt)}</p>
      </div>
    </div>
  );
}