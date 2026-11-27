import clsx from 'clsx'
import Field from '../Field/Field'
import useCombobox from './useCombobox'
import styles from './Combobox.module.css'

export interface ComboboxProps<T> {
  label: string
  items: readonly T[]
  getKey: (item: T) => string
  getLabel: (item: T) => string
  inputValue: string
  onInputChange: (value: string) => void
  onSelect: (item: T) => void
  isLoading?: boolean
  placeholder?: string
}

const Combobox = <T,>({
  label,
  items,
  getKey,
  getLabel,
  inputValue,
  onInputChange,
  onSelect,
  isLoading = false,
  placeholder,
}: ComboboxProps<T>): React.JSX.Element => {
  const { listboxId, isOpen, activeIndex, getOptionId, handleChange, handleKeyDown, handleFocus, handleBlur, selectItem } =
    useCombobox({ items, onInputChange, onSelect })

  const isListVisible = isOpen && items.length > 0
  const activeDescendant = isListVisible && activeIndex >= 0 ? getOptionId(activeIndex) : undefined

  return (
    <div className={styles['combobox']}>
      <Field label={label}>
        <input
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isListVisible}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendant}
          autoComplete="off"
          className={styles['input']}
          value={inputValue}
          placeholder={placeholder}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      </Field>
      {isOpen && isLoading ? (
        <p role="status" className={styles['status']}>
          Buscando…
        </p>
      ) : null}
      {isListVisible ? (
        <ul role="listbox" id={listboxId} aria-label={label} className={styles['listbox']}>
          {items.map((item, index) => (
            <li
              key={getKey(item)}
              role="option"
              id={getOptionId(index)}
              aria-selected={index === activeIndex}
              className={clsx(styles['option'], { [styles['active'] ?? '']: index === activeIndex })}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectItem(item)}
            >
              {getLabel(item)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export default Combobox
