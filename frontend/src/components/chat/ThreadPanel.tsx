import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { getAvatarForUser } from '../../utils/avatarHelper';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import api from '../../services/api';

interface ThreadPanelProps {
  roomId: string;
  parentMessage: any;
  onClose: () => void;
}

const markdownComponents: any = {
  code({_node, inline, className, children, ...props}: any) {
    const match = /language-(\w+)/.exec(className || '')
    return !inline && match ? (
      <SyntaxHighlighter
        style={vscDarkPlus as any}
        language={match[1]}
        PreTag="div"
        {...props}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className={className} {...props}>
        {children}
      </code>
    )
  },
  a: ({_node, ...props}: any) => {
    if (props.href?.startsWith('#mention-')) {
      return <span className="font-semibold text-brand-400 bg-brand-500/20 px-1.5 py-0.5 rounded-md text-sm">{props.children}</span>;
    }
    return <a {...props} className="text-[#a78bfa] hover:underline" />;
  }
};

export /**
 * Slide-out panel for displaying and replying to message threads.
 */
const ThreadPanel: React.FC<ThreadPanelProps> = ({ roomId, parentMessage, onClose }) => {
  const { user } = useAuth();
  const { sendMessage, presenceUsers, messages } = useSocket();
  const [fetchedReplies, setFetchedReplies] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchReplies = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/rooms/${roomId}/messages/${parentMessage.id || parentMessage.sequenceNumber}/replies`);
        setFetchedReplies(res.data);
      } catch (err) {
        console.error('Failed to fetch replies', err);
      } finally {
        setLoading(false);
      }
    };
    if (parentMessage) {
      fetchReplies();
    }
  }, [roomId, parentMessage]);

  const liveReplies = (messages[roomId] || []).filter(m => m.parentId === parentMessage.id);
  
  const allReplies = React.useMemo(() => {
    const map = new Map();
    fetchedReplies.forEach(r => map.set(r.clientMessageId || r.id, r));
    liveReplies.forEach(r => map.set(r.clientMessageId || r.id, r));
    return Array.from(map.values()).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [fetchedReplies, liveReplies]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allReplies]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const content = inputText.trim();
    const clientMsgId = Math.random().toString(36).substring(2, 15);
    setInputText('');

    // Optimistic UI update keyed by clientMessageId so STOMP echo replaces instead of duplicating
    const optimisticReply = {
      clientMessageId: clientMsgId,
      roomId,
      senderId: user?.id,
      senderName: user?.username,
      content,
      createdAt: new Date().toISOString(),
      parentId: parentMessage.id || parentMessage.sequenceNumber,
    };
    setFetchedReplies((prev) => [...prev, optimisticReply]);

    // Send through WebSocket
    sendMessage(roomId, content, clientMsgId, parentMessage.id || parentMessage.sequenceNumber);
  };

  const formatTime = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <aside className="w-80 bg-[#151723] flex flex-col border-l border-white/5 flex-shrink-0 text-left font-sans h-full absolute right-0 z-20 md:relative">
      <div className="h-16 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-[#151723]">
        <h2 className="font-medium text-white flex items-center gap-2 text-base">
          Thread
          <span className="text-text-muted text-xs font-normal">Replies to {parentMessage.senderName}</span>
        </h2>
        <button onClick={onClose} className="text-text-muted hover:text-white p-1 transition-colors">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
        {/* Parent Message */}
        <div className="flex gap-3 mb-6 pb-6 border-b border-white/5">
          <div className="w-8 h-8 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center text-sm shrink-0 select-none">
            {getAvatarForUser(parentMessage.senderName || 'US', presenceUsers)}
          </div>
          <div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="font-semibold text-white text-sm">{parentMessage.senderName}</span>
              <span className="text-[10px] text-text-muted">{formatTime(parentMessage.createdAt || parentMessage.timestamp)}</span>
            </div>
            <div className="text-[14px] leading-relaxed text-gray-200 prose prose-invert prose-sm max-w-none prose-p:my-0 prose-a:text-[#a78bfa] prose-code:text-[#a78bfa] prose-code:bg-[#8b5cf6]/10 prose-code:px-1 prose-code:rounded">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {parentMessage.content || ''}
              </ReactMarkdown>
            </div>
          </div>
        </div>

        {/* Replies */}
        <div className="space-y-4">
          <div className="text-xs font-medium text-text-muted mb-2">
            {allReplies.length} {allReplies.length === 1 ? 'reply' : 'replies'}
          </div>
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            allReplies.map((reply, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center text-sm shrink-0 select-none">
                  {getAvatarForUser(reply.senderName || 'US', presenceUsers)}
                </div>
                <div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="font-semibold text-white text-sm">{reply.senderName}</span>
                    <span className="text-[10px] text-text-muted">{formatTime(reply.createdAt)}</span>
                  </div>
                  <div className="text-[14px] leading-relaxed text-gray-200 prose prose-invert prose-sm max-w-none prose-p:my-0 prose-a:text-[#a78bfa] prose-code:text-[#a78bfa] prose-code:bg-[#8b5cf6]/10 prose-code:px-1 prose-code:rounded">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {reply.content || ''}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="p-4 border-t border-white/5 bg-[#0f111a] shrink-0">
        <form onSubmit={handleSendReply} className="bg-[#1f2233] border border-white/10 rounded-lg flex flex-col focus-within:border-brand-500/50 transition-all">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full bg-transparent border-0 text-sm placeholder-text-muted/70 px-3 py-2 outline-none text-white"
            placeholder="Reply..."
          />
        </form>
      </div>
    </aside>
  );
};

