import { useId, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'

interface UseComboboxParams<T> {
  items: readonly T[]
  onInputChange: (value: string) => void
  onSelect: (item: T) => void
}

interface UseComboboxResult<T> {
  listboxId: string
  isOpen: boolean
  activeIndex: number
  getOptionId: (index: number) => string
  handleChange: (event: ChangeEvent<HTMLInputElement>) => void
  handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  handleFocus: () => void
  handleBlur: () => void
  selectItem: (item: T) => void
}

const NO_ACTIVE_OPTION = -1

const useCombobox = <T,>({ items, onInputChange, onSelect }: UseComboboxParams<T>): UseComboboxResult<T> => {
  const baseId = useId()
  const listboxId = `${baseId}-listbox`
  const [isOpen, setIsOpen] = useState(false)
  const [rawActiveIndex, setActiveIndex] = useState(NO_ACTIVE_OPTION)
  const activeIndex = rawActiveIndex < items.length ? rawActiveIndex : NO_ACTIVE_OPTION

  const getOptionId = (index: number): string => `${baseId}-option-${index}`

  const close = (): void => {
    setIsOpen(false)
    setActiveIndex(NO_ACTIVE_OPTION)
  }

  const selectItem = (item: T): void => {
    onSelect(item)
    close()
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onInputChange(event.target.value)
    setIsOpen(true)
    setActiveIndex(NO_ACTIVE_OPTION)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex(items.length === 0 ? NO_ACTIVE_OPTION : (activeIndex + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex(items.length === 0 ? NO_ACTIVE_OPTION : activeIndex <= 0 ? items.length - 1 : activeIndex - 1)
    } else if (event.key === 'Enter') {
      const activeItem = items[activeIndex]
      if (isOpen && activeItem !== undefined) {
        event.preventDefault()
        selectItem(activeItem)
      }
    } else if (event.key === 'Escape') {
      close()
    }
  }

  return {
    listboxId,
    isOpen,
    activeIndex,
    getOptionId,
    handleChange,
    handleKeyDown,
    handleFocus: () => setIsOpen(true),
    handleBlur: close,
    selectItem,
  }
}

export default useCombobox
