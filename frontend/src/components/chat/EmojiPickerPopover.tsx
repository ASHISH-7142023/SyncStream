import React, { useState } from 'react';
import { fileService } from '../../services/fileService';

interface CustomEmojiItem {
  id: string;
  shortcut: string;
  imageUrl: string;
}

interface EmojiPickerPopoverProps {
  customEmojis: CustomEmojiItem[];
  onInsertEmoji: (value: string) => void;
  onOpenUploadModal: () => void;
}

const EMOJI_KEYWORDS: Record<string, string> = {
  '😀': 'grinning smile happy',
  '😃': 'smile happy joy',
  '😄': 'smile laugh happy',
  '😁': 'grin happy teeth',
  '😆': 'laugh lol happy',
  '😅': 'sweat smile nervous laugh',
  '😂': 'joy laugh tears lol funny',
  '🤣': 'rofl laugh funny floor',
  '😊': 'blush smile cute happy',
  '😇': 'angel halo innocent',
  '🙂': 'slight smile calm',
  '😉': 'wink flirt',
  '😍': 'heart eyes love crush',
  '🥰': 'love hearts adore warm',
  '😘': 'kiss love heart',
  '😎': 'cool sunglasses chill',
  '🤓': 'nerd glasses geek',
  '🤩': 'star struck amazed excited',
  '🥳': 'party celebrate birthday hat',
  '🥺': 'pleading puppy eyes',
  '😢': 'cry sad tear',
  '😭': 'sob cry sad',
  '😡': 'angry mad rage',
  '🤯': 'mind blown explode',
  '😱': 'scream shock scared',
  '🤗': 'hug warm',
  '🤔': 'think hmm wonder',
  '😴': 'sleep tired zzz',
  '😈': 'devil purple evil',
  '👻': 'ghost halloween spooky',
  '💀': 'skull dead rip',
  '👽': 'alien ufo',
  '🤖': 'robot bot ai syncbot',
  '👋': 'wave hello hi bye',
  '👌': 'ok okay perfect',
  '✌️': 'peace victory v',
  '🤞': 'fingers crossed luck',
  '👍': 'thumbs up yes approve like',
  '👎': 'thumbs down no dislike',
  '👏': 'clap applause congrats',
  '🙌': 'raise hands celebrate praise',
  '🤝': 'handshake deal agree',
  '🙏': 'pray thanks please hope',
  '💪': 'muscle strong flex',
  '👀': 'eyes look watch',
  '🐶': 'dog puppy pet',
  '🐱': 'cat kitty pet',
  '🐼': 'panda bear',
  '🦁': 'lion king',
  '🐸': 'frog pepe',
  '🦄': 'unicorn magic',
  '🚀': 'rocket launch space ship fast',
  '🍕': 'pizza food slice',
  '🍔': 'burger food',
  '☕': 'coffee cafe tea mug',
  '🎂': 'cake birthday party',
  '🍻': 'beer cheers party drink',
  '🥂': 'champagne toast cheers party celebrate',
  '⚽': 'soccer football ball sport',
  '🏀': 'basketball ball sport',
  '🏆': 'trophy win winner champion award',
  '🥇': 'gold medal first win',
  '🎯': 'target bullseye goal',
  '🎲': 'dice game roll luck',
  '🎮': 'game controller gaming play',
  '🎨': 'art paint draw palette',
  '🎤': 'mic microphone sing voice',
  '🎧': 'headphones music audio',
  '💡': 'idea light bulb bright',
  '📱': 'phone mobile device',
  '💻': 'laptop computer code',
  '🔍': 'search find zoom',
  '🔒': 'lock secure private',
  '🔑': 'key unlock',
  '🎁': 'gift present birthday party',
  '🎈': 'balloon party celebrate',
  '🪄': 'magic wand',
  '🎊': 'confetti party celebrate',
  '🎉': 'party tada confetti celebrate',
  '❤️': 'red heart love like',
  '🧡': 'orange heart love',
  '💛': 'yellow heart love',
  '💚': 'green heart love',
  '💙': 'blue heart love',
  '💜': 'purple heart love syncstream',
  '🖤': 'black heart',
  '🤍': 'white heart',
  '💔': 'broken heart sad',
  '💖': 'sparkling heart love',
  '✨': 'sparkles stars magic shine',
  '🔥': 'fire hot lit flame',
  '💯': '100 hundred perfect score',
  '✅': 'check done yes ok',
  '🇮🇳': 'india flag',
  '🇺🇸': 'usa america flag',
};

const emojiCategories = [
  {
    name: 'Smileys & Emotion',
    icon: '😀',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🫣', '🤭', '🫢', '🤫', '🤥', '😶', '😶‍🌫️', '😐', '😑', '😬', '🫠', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '😵‍💫', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'],
  },
  {
    name: 'People & Body',
    icon: '👋',
    emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅', '👄', '💋', '🩸'],
  },
  {
    name: 'Animals & Nature',
    icon: '🐱',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦤', '🪶', '🦩', '🦚', '🦜', '🐊', '🐢', '🦎', '🐍', '🐲', '🐉', '🦕', '🦖', '🐳', '🐋', '🐬', '🦭', '🐟', '🐠', '🐡', '🦈', '🐙', '🐚', '🪸', '🐌', '🦋', '🐛', '🐜', '🐝', '🪲', '🐞', '🦗', '🕷️', '🕸️', '🦂', '🦟', '🪰', '🪱', '🪱', '🦠', '💐', '🌸', '💮', '🏵️', '🌹', '🥀', '🌺', '🌻', '🌼', '🌷', '🌱', '🪴', '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '🍀', '🍁', '🍂', '🍃'],
  },
  {
    name: 'Food & Drink',
    icon: '🍔',
    emojis: ['🍇', '🍈', '🍉', '🍊', '🍋', '🍌', '🍍', '🥭', '🍎', '🍏', '🍐', '🍑', '🍒', '🍓', '🫐', '🥝', '🍅', '🫒', '🥥', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🫘', '🌰', '🍞', '🥐', '🥖', '🫓', '🥨', '🥯', '🥞', '🧇', '🧀', '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🫔', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🫕', '🥣', '🥗', '🍿', '🧈', '🧂', '🥫', '🍱', '🍘', '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🍥', '🦪', '🍡', '🥟', '🥠', '🥡', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯', '🍼', '🥛', '☕', '🫖', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤', '🧋', '🧃', '🧉', '🧊'],
  },
  {
    name: 'Travel & Places',
    icon: '🚗',
    emojis: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛵', '🏍️', '🛺', '🚲', '🛴', '🛹', '🛼', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚂', '🚆', '🚇', '🚊', '🚉', '🚁', '🛩️', '✈️', '🛫', '🛬', '🚀', '🛸', '🛰️', '⛵', '🛥️', '🚤', '🚢', '⚓', '🛟', '🚧', '⛽', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏬', '🏭', '🏰', '🏯', '🏟️', '🗽', '🗼', '⛲', '⛺', '🌁', '🌃', '🌄', '🌅', '🌆', '🌇', '🌉', '🎠', '🎡', '🎢'],
  },
  {
    name: 'Activities & Events',
    icon: '⚽',
    emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '🥌', '🎿', '⛷️', '🏂', '🏋️', '🤺', '🤼', '🤸', '⛹️', '🤾', '🧗', '🧘', '🚴', '🚵', '🏊', '🤽', '🚣', '🏄', '🏇', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎫', '🎟️', '🎪', '🎭', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🪕', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🎰', '🧩'],
  },
  {
    name: 'Objects & Devices',
    icon: '💡',
    emojis: ['⌚', '📱', '💻', '⌨️', '🖱️', '🖨️', '📺', '📷', '📹', '📼', '🔍', '🔎', '💡', '🔦', '🏮', '🪔', '📔', '📕', '📖', '📗', '📘', '📙', '📚', '📓', '📒', '📃', '📜', '📄', '📰', '📊', '📋', '📌', '📍', '📎', '📏', '📐', '✂️', '🗃️', '🗑️', '🔒', '🔓', '🔏', '🔐', '🔑', '🗝️', '🔨', '🪓', '⛏️', '🛠️', '🛡️', '🪚', '🔧', '🔩', '⚙️', '⚖️', '🔗', '⛓️', '🪝', '🧰', '🧲', '🪜', '🔬', '🔭', '📡', '💉', '💊', '🩹', '🪒', '🧴', '🧻', '🧼', '🧽', '🪠', '🧹', '🧺', '🚪', '🪞', '🪟', '🪑', '🛋️', '🛏️', '🧸', '🖼️', '🛍️', '🎁', '🎈', '🎏', '🎀', '🪄', '🪅', '🎊', '🎉'],
  },
  {
    name: 'Symbols & Flags',
    icon: '🔣',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '📴', '📳', '🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏳️‍⚧️', '🇺🇸', '🇬🇧', '🇨🇦', '🇪🇺', '🇯🇵', '🇩🇪', '🇫🇷', '🇮🇹', '🇮🇳', '🇨🇳'],
  },
];

/**
 * Searchable emoji and custom-emoji picker popover for room chat composition.
 */
export const EmojiPickerPopover: React.FC<EmojiPickerPopoverProps> = ({
  customEmojis,
  onInsertEmoji,
  onOpenUploadModal,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const renderCustomEmojiGrid = (items: CustomEmojiItem[]) => (
    <div className="grid grid-cols-7 gap-1 mb-3">
      {items.map((ce) => {
        const fileId = ce.imageUrl?.split('/').pop() || '';
        return (
          <button
            key={ce.id}
            type="button"
            onClick={() => onInsertEmoji(`:${ce.shortcut}: `)}
            className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
            title={`:${ce.shortcut}:`}
          >
            <img
              src={fileId ? fileService.getFileUrl(fileId) : ce.imageUrl}
              alt={ce.shortcut}
              className="w-6 h-6 object-contain"
            />
          </button>
        );
      })}
    </div>
  );

  const trimmedQuery = searchQuery.trim();
  const normalizedQuery = trimmedQuery.toLowerCase().replace(/^:|:$/g, '');
  const matchingCustom = trimmedQuery
    ? customEmojis.filter((ce) => ce.shortcut.toLowerCase().includes(normalizedQuery))
    : [];
  const matchingStandard = trimmedQuery
    ? Array.from(
        new Set(
          emojiCategories.flatMap((cat) =>
            cat.emojis.filter(
              (emoji) =>
                emoji.includes(normalizedQuery) ||
                cat.name.toLowerCase().includes(normalizedQuery) ||
                (EMOJI_KEYWORDS[emoji] || '').toLowerCase().includes(normalizedQuery)
            )
          )
        )
      ).slice(0, 70)
    : [];

  return (
    <div className="absolute bottom-12 left-0 w-80 bg-[#1f2233] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col h-96 animate-scale-in">
      <div className="p-2 bg-[#151723] border-b border-white/5 shrink-0">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search emojis or :custom:..."
          className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-text-muted outline-none focus:border-[#8b5cf6]"
        />
      </div>

      <div className="flex bg-[#151723] border-b border-white/5 px-1.5 py-1 justify-between shrink-0 overflow-x-auto">
        {emojiCategories.map((cat, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedCategory(idx);
              setSearchQuery('');
            }}
            className={`w-7 h-7 flex items-center justify-center rounded-lg text-base hover:bg-white/5 transition-colors cursor-pointer shrink-0 ${
              selectedCategory === idx && !searchQuery ? 'bg-white/10 text-white' : 'text-text-muted'
            }`}
            title={cat.name}
            style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
          >
            {cat.icon}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(emojiCategories.length);
            setSearchQuery('');
          }}
          className={`w-7 h-7 flex items-center justify-center rounded-lg text-sm hover:bg-white/5 transition-colors cursor-pointer shrink-0 ${
            selectedCategory === emojiCategories.length && !searchQuery
              ? 'bg-[#8b5cf6]/30 text-[#a78bfa]'
              : 'text-text-muted'
          }`}
          title="Server Custom Emojis"
        >
          <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin text-left">
        {trimmedQuery ? (
          <>
            <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider mb-2 select-none">
              Search Results
            </h4>
            {matchingCustom.length === 0 && matchingStandard.length === 0 ? (
              <div className="text-xs text-text-muted py-6 text-center">
                No matching emojis for "{trimmedQuery}"
              </div>
            ) : (
              <>
                {matchingCustom.length > 0 && renderCustomEmojiGrid(matchingCustom)}
                <div className="grid grid-cols-7 gap-1">
                  {matchingStandard.map((emoji, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onInsertEmoji(emoji)}
                      className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
                      title={EMOJI_KEYWORDS[emoji] || emoji}
                      style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        ) : selectedCategory === emojiCategories.length ? (
          <>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider select-none">
                Server Custom Emojis ({customEmojis.length})
              </h4>
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="text-[11px] text-[#a78bfa] hover:underline cursor-pointer"
              >
                + Upload
              </button>
            </div>
            {customEmojis.length === 0 ? (
              <div className="text-xs text-text-muted py-6 text-center">
                No custom emojis yet. Click <strong>+ Upload</strong> to add one!
              </div>
            ) : (
              renderCustomEmojiGrid(customEmojis)
            )}
          </>
        ) : (
          <>
            <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider mb-2 select-none">
              {emojiCategories[selectedCategory].name}
            </h4>
            <div className="grid grid-cols-7 gap-1">
              {emojiCategories[selectedCategory].emojis.map((emoji, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onInsertEmoji(emoji)}
                  className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
                  style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
