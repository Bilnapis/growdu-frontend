import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  placeholder?: string
  search?: {
    placeholder?: string
    /** When provided, the caller supplies filtered options. */
    onChange?: (query: string) => void
    loading?: boolean
    loadingMore?: boolean
    onReachEnd?: () => void
    emptyContent?: ReactNode
  }
}

type SelectOption = {
  value: string
  label: string
  disabled: boolean
  hidden: boolean
  group: string | null
}

type OpenMenu = {
  options: SelectOption[]
  activeIndex: number
}

function readOptions(select: HTMLSelectElement): SelectOption[] {
  return Array.from(select.options, (option) => ({
    value: option.value,
    label: option.label,
    disabled: option.matches(':disabled'),
    hidden: option.hidden,
    group:
      option.parentElement instanceof HTMLOptGroupElement
        ? option.parentElement.label
        : null,
  }))
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      children,
      placeholder,
      search,
      multiple,
      size,
      onChange,
      onPointerDown,
      onClick,
      onKeyDown,
      onBlur,
      onFocus,
      onInvalid,
      style,
      ...props
    },
    ref,
  ) => {
    const selectRef = useRef<HTMLSelectElement | null>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement | null>(null)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const typeahead = useRef({ text: '', time: 0 })
    const searchInputRef = useRef<HTMLInputElement>(null)
    const listId = useId()
    const panelId = `${listId}-panel`
    const [menu, setMenu] = useState<OpenMenu | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedLabel, setSelectedLabel] = useState(placeholder ?? '')
    const [fieldLabel, setFieldLabel] = useState('')
    const [validationMessage, setValidationMessage] = useState('')
    const showChevron = !multiple && (size === undefined || size <= 1)
    const supportsPopover =
      typeof HTMLElement !== 'undefined' &&
      'showPopover' in HTMLElement.prototype
    const searchable = search !== undefined
    const canAppendOptions = search?.onReachEnd !== undefined
    const customPopup = showChevron && (supportsPopover || searchable)
    const isOpen = customPopup && menu !== null
    const localQuery = search?.onChange
      ? ''
      : searchQuery.trim().toLocaleLowerCase()
    const visibleOptions = search?.loading
      ? []
      : (menu?.options ?? []).flatMap((option, index) =>
          option.hidden ||
          (localQuery && !option.label.toLocaleLowerCase().includes(localQuery))
            ? []
            : [{ ...option, index }],
        )
    const activeIndex =
      visibleOptions.find(
        ({ index, disabled }) => index === menu?.activeIndex && !disabled,
      )?.index ??
      visibleOptions.find(({ disabled }) => !disabled)?.index ??
      -1
    const selectClassName = cn(
      'peer h-11 w-full min-w-0 rounded-md border border-input bg-[var(--color-surface)] px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive',
      className,
    )

    useLayoutEffect(() => {
      const select = selectRef.current
      if (!select) return
      setSelectedLabel(select.selectedOptions[0]?.label ?? placeholder ?? '')
      setFieldLabel(
        Array.from(select.labels ?? [], (label) =>
          label.textContent?.trim(),
        ).join(' '),
      )
    }, [props.value, props.defaultValue, children, placeholder])

    useEffect(() => {
      const select = selectRef.current
      const form = select?.form
      if (!select || !form) return
      const reset = () =>
        queueMicrotask(() => {
          if (!select.isConnected) return
          setSelectedLabel(select.selectedOptions[0]?.label ?? '')
          setValidationMessage('')
          setMenu(null)
        })
      form.addEventListener('reset', reset)
      return () => form.removeEventListener('reset', reset)
    }, [props.form])

    function openMenu(edge?: 'first' | 'last') {
      const select = selectRef.current
      if (!select || select.matches(':disabled')) return
      const options = readOptions(select)
      const enabled = options.flatMap((option, index) =>
        option.disabled || option.hidden ? [] : [index],
      )
      const selected = options[select.selectedIndex]
      const activeIndex =
        edge === 'last'
          ? (enabled[enabled.length - 1] ?? -1)
          : edge === 'first' ||
              !selected ||
              selected.disabled ||
              selected.hidden
            ? (enabled[0] ?? -1)
            : select.selectedIndex
      typeahead.current = { text: '', time: 0 }
      setMenu({ options, activeIndex })
    }

    function chooseOption(index: number) {
      const select = selectRef.current
      const option = select?.options[index]
      if (
        !select ||
        select.matches(':disabled') ||
        !option ||
        option.matches(':disabled') ||
        option.hidden
      )
        return
      select.selectedIndex = index
      select.dispatchEvent(new Event('change', { bubbles: true }))
      setMenu(null)
      if (searchable) triggerRef.current?.focus({ preventScroll: true })
    }

    function moveActiveOption(key: string) {
      if (!menu) return
      const enabled = visibleOptions.flatMap(({ index, disabled }) =>
        disabled ? [] : [index],
      )
      const position = enabled.indexOf(activeIndex)
      const direction = key === 'ArrowDown' || key === 'PageDown' ? 1 : -1
      const step = key.startsWith('Page') ? 10 : 1
      const next = Math.max(
        0,
        Math.min(enabled.length - 1, position + direction * step),
      )
      setMenu({ ...menu, activeIndex: enabled[next] ?? -1 })
    }

    function handlePopupBlur(event: FocusEvent<HTMLElement>) {
      if (wrapperRef.current?.contains(event.relatedTarget)) return
      if (onBlur)
        selectRef.current?.dispatchEvent(
          new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: event.relatedTarget,
          }),
        )
      setMenu(null)
    }

    function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMenu(null)
        triggerRef.current?.focus({ preventScroll: true })
      } else if (event.key === 'Enter') {
        event.preventDefault()
        chooseOption(activeIndex)
      } else if (
        ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)
      ) {
        event.preventDefault()
        moveActiveOption(event.key)
      }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLSelectElement>) {
      onKeyDown?.(event)
      if (
        event.defaultPrevented ||
        !customPopup ||
        event.currentTarget.matches(':disabled')
      )
        return

      if (event.key === 'Escape' && menu) {
        event.preventDefault()
        event.stopPropagation()
        setMenu(null)
      } else if (event.key === 'Tab') {
        if (menu && !searchable && activeIndex >= 0) chooseOption(activeIndex)
        else setMenu(null)
      } else if (
        event.key === 'Enter' ||
        (event.key === ' ' && Date.now() - typeahead.current.time > 700)
      ) {
        event.preventDefault()
        if (menu) chooseOption(activeIndex)
        else openMenu()
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        openMenu(event.key === 'Home' ? 'first' : 'last')
      } else if (
        ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)
      ) {
        event.preventDefault()
        if (event.altKey && event.key === 'ArrowDown') {
          if (!menu) openMenu()
          return
        }
        if (event.altKey && event.key === 'ArrowUp') {
          if (menu) chooseOption(activeIndex)
          return
        }
        if (!menu) {
          openMenu()
          return
        }
        moveActiveOption(event.key)
      } else if (
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault()
        if (searchable) {
          setSearchQuery(event.key)
          search?.onChange?.(event.key)
          openMenu()
          return
        }
        const options = menu?.options ?? readOptions(event.currentTarget)
        const now = Date.now()
        const previous =
          now - typeahead.current.time <= 700 ? typeahead.current.text : ''
        const text = (previous + event.key).toLocaleLowerCase()
        typeahead.current = { text, time: now }
        const repeated = Array.from(text).every(
          (character) => character === text[0],
        )
        const query = repeated ? event.key.toLocaleLowerCase() : text
        const current = menu?.activeIndex ?? event.currentTarget.selectedIndex
        const start = current + (repeated || !previous ? 1 : 0)
        const index = Array.from(
          { length: options.length },
          (_, offset) => (start + offset + options.length) % options.length,
        ).find(
          (candidate) =>
            !options[candidate].disabled &&
            !options[candidate].hidden &&
            options[candidate].label
              .trim()
              .toLocaleLowerCase()
              .startsWith(query),
        )
        setMenu({ options, activeIndex: index ?? menu?.activeIndex ?? current })
      }
    }

    useEffect(() => {
      const select = selectRef.current
      if (!select) return
      // Read the committed option nodes when asynchronous choices change.
      setMenu((current) => {
        if (!current || select.matches(':disabled')) return null
        const options = readOptions(select)
        const preserveActiveIndex =
          canAppendOptions &&
          current.options.every(
            (option, index) => option.value === options[index]?.value,
          )
        return {
          options,
          activeIndex: preserveActiveIndex
            ? current.activeIndex
            : select.selectedIndex,
        }
      })
    }, [canAppendOptions, children, placeholder, props.disabled])

    useLayoutEffect(() => {
      const select = triggerRef.current
      const panel = panelRef.current
      if (!isOpen || !select || !panel) return

      function positionPanel() {
        if (!select || !panel) return
        const bounds = select.getBoundingClientRect()
        const width = Math.min(bounds.width, window.innerWidth - 16)
        const below = window.innerHeight - bounds.bottom - 12
        const above = bounds.top - 12
        const openAbove = searchable && below < 160 && above > below
        Object.assign(panel.style, {
          top: openAbove ? 'auto' : `${bounds.bottom + 4}px`,
          bottom: openAbove
            ? `${window.innerHeight - bounds.top + 4}px`
            : 'auto',
          left: `${Math.max(8, Math.min(bounds.left, window.innerWidth - width - 8))}px`,
          width: `${width}px`,
          maxHeight: `${Math.max(40, Math.min(searchable ? 320 : 240, openAbove ? above : below))}px`,
        })
      }
      positionPanel()
      if (supportsPopover) panel.showPopover()
      searchInputRef.current?.focus({ preventScroll: true })
      const observer = new ResizeObserver(positionPanel)
      observer.observe(select)
      const dismiss = (event: PointerEvent) => {
        if (
          event.target instanceof Node &&
          !wrapperRef.current?.contains(event.target)
        )
          setMenu(null)
      }
      const scroll = (event: Event) => {
        if (event.target instanceof Node && !panel.contains(event.target))
          setMenu(null)
      }
      document.addEventListener('pointerdown', dismiss, true)
      window.addEventListener('resize', positionPanel)
      window.addEventListener('scroll', scroll, true)
      return () => {
        if (supportsPopover && panel.isConnected) panel.hidePopover()
        observer.disconnect()
        document.removeEventListener('pointerdown', dismiss, true)
        window.removeEventListener('resize', positionPanel)
        window.removeEventListener('scroll', scroll, true)
      }
    }, [isOpen, searchable, supportsPopover])

    useEffect(() => {
      if (isOpen)
        document
          .getElementById(`${listId}-${activeIndex}`)
          ?.scrollIntoView({ block: 'nearest' })
    }, [activeIndex, isOpen, listId])

    return (
      <div ref={wrapperRef} className="relative min-w-0">
        <select
          {...props}
          multiple={multiple}
          size={size}
          ref={(select) => {
            selectRef.current = select
            if (typeof ref === 'function') ref(select)
            else if (ref) ref.current = select
          }}
          tabIndex={customPopup ? -1 : props.tabIndex}
          aria-hidden={customPopup ? true : props['aria-hidden']}
          className={
            customPopup
              ? 'sr-only'
              : cn(
                  selectClassName,
                  showChevron &&
                    'appearance-none pe-10 forced-colors:appearance-auto',
                )
          }
          style={customPopup ? undefined : style}
          onPointerDown={onPointerDown}
          onClick={(event) => {
            onClick?.(event)
            if (!customPopup) return
            const cancelled = event.defaultPrevented
            event.preventDefault()
            if (cancelled) return
            triggerRef.current?.focus({ preventScroll: true })
            if (menu) setMenu(null)
            else openMenu()
          }}
          onKeyDown={handleKeyDown}
          onFocus={(event) => {
            onFocus?.(event)
            if (customPopup && document.activeElement === event.currentTarget)
              triggerRef.current?.focus({ preventScroll: true })
          }}
          onInvalid={(event) => {
            onInvalid?.(event)
            if (!customPopup || event.defaultPrevented) return
            event.preventDefault()
            setValidationMessage(event.currentTarget.validationMessage)
            const firstInvalid = event.currentTarget.form?.querySelector(
              'input:invalid, select:invalid, textarea:invalid',
            )
            if (!firstInvalid || firstInvalid === event.currentTarget)
              triggerRef.current?.focus()
          }}
          onBlur={(event) => {
            onBlur?.(event)
            setMenu(null)
          }}
          onChange={(event) => {
            setMenu(null)
            setValidationMessage('')
            onChange?.(event)
            const select = event.currentTarget
            queueMicrotask(() => {
              if (select.isConnected)
                setSelectedLabel(select.selectedOptions[0]?.label ?? '')
            })
          }}
        >
          {placeholder !== undefined ? (
            <option value="">{placeholder}</option>
          ) : null}
          {children}
        </select>
        {customPopup ? (
          <button
            ref={triggerRef}
            id={`${listId}-trigger`}
            type="button"
            role="combobox"
            disabled={props.disabled}
            tabIndex={props.tabIndex}
            autoFocus={props.autoFocus}
            title={props.title}
            dir={props.dir}
            style={style}
            aria-label={props['aria-label'] ?? (fieldLabel || undefined)}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={
              [
                props['aria-describedby'],
                validationMessage ? `${listId}-error` : undefined,
              ]
                .filter(Boolean)
                .join(' ') || undefined
            }
            aria-invalid={validationMessage ? true : props['aria-invalid']}
            aria-required={props.required || props['aria-required']}
            aria-expanded={isOpen}
            aria-haspopup={searchable ? 'dialog' : 'listbox'}
            aria-controls={isOpen ? (searchable ? panelId : listId) : undefined}
            aria-activedescendant={
              isOpen && !searchable && activeIndex >= 0
                ? `${listId}-${activeIndex}`
                : undefined
            }
            className={cn(
              selectClassName,
              'flex items-center justify-between gap-3 text-start',
            )}
            onPointerDown={(event) => {
              if (!onPointerDown || !selectRef.current) return
              const forwarded = new PointerEvent('pointerdown', {
                bubbles: true,
                cancelable: true,
                button: event.button,
                pointerType: event.pointerType,
              })
              event.stopPropagation()
              if (!selectRef.current.dispatchEvent(forwarded))
                event.preventDefault()
            }}
            onClick={(event) => {
              event.stopPropagation()
              selectRef.current?.click()
            }}
            onKeyDown={(event) => {
              event.stopPropagation()
              const forwarded = new window.KeyboardEvent('keydown', {
                key: event.key,
                code: event.code,
                altKey: event.altKey,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                shiftKey: event.shiftKey,
                bubbles: true,
                cancelable: true,
              })
              if (!selectRef.current?.dispatchEvent(forwarded))
                event.preventDefault()
            }}
            onFocus={(event) => {
              if (onFocus)
                selectRef.current?.dispatchEvent(
                  new FocusEvent('focusin', {
                    bubbles: true,
                    relatedTarget: event.relatedTarget,
                  }),
                )
            }}
            onBlur={handlePopupBlur}
          >
            <span className="min-w-0 truncate">{selectedLabel}</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </button>
        ) : showChevron ? (
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground peer-disabled:opacity-50 forced-colors:hidden"
          />
        ) : null}
        {customPopup ? (
          <div
            ref={(panel) => {
              panelRef.current = panel
              if (supportsPopover && panel && !panel.hasAttribute('popover')) {
                panel.setAttribute('popover', 'manual')
              }
            }}
            id={panelId}
            hidden={!supportsPopover && !isOpen}
            role={searchable ? 'dialog' : undefined}
            aria-label={
              searchable
                ? (props['aria-label'] ?? (fieldLabel || 'Pilihan'))
                : undefined
            }
            dir={props.dir}
            className="fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-md border border-input bg-[var(--color-surface)] p-1 text-sm font-normal text-foreground shadow-[var(--shadow-md)]"
            onBlur={handlePopupBlur}
            onScroll={(event) => {
              const panel = event.currentTarget
              if (
                isOpen &&
                event.target === panel &&
                panel.scrollHeight - panel.scrollTop - panel.clientHeight < 48
              ) {
                search?.onReachEnd?.()
              }
            }}
          >
            {searchable ? (
              <div className="sticky top-0 z-10 bg-[var(--color-surface)] px-1 pb-3 pt-1">
                <Search
                  className="pointer-events-none absolute start-4 top-6 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  ref={searchInputRef}
                  type="search"
                  role="combobox"
                  aria-label={search?.placeholder ?? 'Cari pilihan'}
                  aria-autocomplete="list"
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  aria-activedescendant={
                    activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
                  }
                  autoComplete="off"
                  className="h-10 ps-9 focus-visible:ring-0"
                  placeholder={search?.placeholder ?? 'Cari pilihan...'}
                  value={searchQuery}
                  onChange={(event) => {
                    const query = event.target.value
                    setSearchQuery(query)
                    search?.onChange?.(query)
                    setMenu(
                      (current) => current && { ...current, activeIndex: -1 },
                    )
                  }}
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
            ) : null}
            <div
              id={listId}
              role="listbox"
              aria-label={props['aria-label'] ?? (fieldLabel || 'Pilihan')}
              aria-labelledby={props['aria-labelledby']}
              aria-busy={search?.loading || search?.loadingMore}
              onMouseDown={(event) => {
                if (event.target !== event.currentTarget) event.preventDefault()
              }}
            >
              {visibleOptions.map((option, position) => (
                <div key={option.index}>
                  {option.group &&
                  option.group !== visibleOptions[position - 1]?.group ? (
                    <p className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                      {option.group}
                    </p>
                  ) : null}
                  <div
                    id={`${listId}-${option.index}`}
                    role="option"
                    aria-selected={
                      option.index === selectRef.current?.selectedIndex
                    }
                    aria-disabled={option.disabled || undefined}
                    className={cn(
                      'flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded px-3 py-2 text-start',
                      searchable && 'scroll-mt-14',
                      (activeIndex === option.index ||
                        option.index === selectRef.current?.selectedIndex) &&
                        !option.disabled &&
                        'bg-[var(--color-primary-soft)] text-primary-text',
                      option.disabled && 'cursor-not-allowed opacity-50',
                    )}
                    onPointerMove={(event) => {
                      if (
                        menu &&
                        event.pointerType !== 'touch' &&
                        !option.disabled &&
                        activeIndex !== option.index
                      )
                        setMenu({ ...menu, activeIndex: option.index })
                    }}
                    onClick={() => chooseOption(option.index)}
                  >
                    <span className="min-w-0 break-words">{option.label}</span>
                    {option.index === selectRef.current?.selectedIndex ? (
                      <Check
                        className="h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            {isOpen && search?.loadingMore ? (
              <p role="status" className="px-3 py-2 text-muted-foreground">
                Memuat pilihan berikutnya…
              </p>
            ) : null}
            {isOpen && visibleOptions.length === 0 ? (
              search?.loading ? (
                <p role="status" className="px-3 py-2 text-muted-foreground">
                  Memuat pilihan...
                </p>
              ) : (
                (search?.emptyContent ?? (
                  <p role="status" className="px-3 py-2 text-muted-foreground">
                    {searchQuery.trim()
                      ? 'Tidak ada pilihan yang cocok.'
                      : 'Tidak ada pilihan tersedia.'}
                  </p>
                ))
              )
            ) : null}
          </div>
        ) : null}
        {validationMessage ? (
          <p
            id={`${listId}-error`}
            role="alert"
            className="mt-1 text-xs text-destructive"
          >
            {validationMessage}
          </p>
        ) : null}
      </div>
    )
  },
)
Select.displayName = 'Select'

export { Select }
