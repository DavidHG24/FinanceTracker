import { useState, useRef, useEffect } from 'react'
import EmojiPicker from 'emoji-picker-react'
import { Smile } from 'lucide-react'

const CustomEmojiPicker = ({ onEmojiSelect, selectedEmoji }) => {
  const [showPicker, setShowPicker] = useState(false)
  const [position, setPosition] = useState('bottom')
  const buttonRef = useRef(null)

  const handleEmojiClick = (emojiData) => {
    onEmojiSelect(emojiData.emoji)
    setShowPicker(false)
  }

  const handleTogglePicker = () => {
    if (!showPicker && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      
      if (spaceBelow < 400 && spaceAbove > 400) {
        setPosition('top')
      } else {
        setPosition('bottom')
      }
    }
    setShowPicker(!showPicker)
  }

  return (
    <>
      <div className="relative inline-block">
        <button
          ref={buttonRef}
          type="button"
          onClick={handleTogglePicker}
          className="w-12 h-12 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
        >
          {selectedEmoji ? (
            <span className="text-xl">{selectedEmoji}</span>
          ) : (
            <Smile className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          )}
        </button>
      </div>
      
      {showPicker && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-50" 
            onClick={() => setShowPicker(false)}
          ></div>
          
          {/* Picker - Renderizado fuera del contenedor padre */}
          <div 
            className="fixed z-50"
            style={{
              left: buttonRef.current ? buttonRef.current.getBoundingClientRect().left + (buttonRef.current.offsetWidth / 2) - 150 : '50%',
              top: buttonRef.current ? (position === 'top' ? buttonRef.current.getBoundingClientRect().top - 420 : buttonRef.current.getBoundingClientRect().bottom - 200) : '50%',
              transform: 'translateX(-50%)'
            }}
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                width={300}
                height={400}
                previewConfig={{
                  showPreview: false
                }}
                skinTonesDisabled
                searchDisabled={false}
                categories={[
                  'smileys_people',
                  'animals_nature',
                  'food_drink',
                  'travel_places',
                  'activities',
                  'objects',
                  'symbols'
                ]}
              />
            </div>
          </div>
        </>
      )}
    </>
  )
}

export default CustomEmojiPicker