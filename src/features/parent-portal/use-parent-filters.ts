import { useSearchParams } from 'react-router-dom'

export function useParentFilters() {
  const [params, setParams] = useSearchParams()
  function filter(name: string, value: string) {
    setParams((old) => {
      const next = new URLSearchParams(old)
      next.delete('page')
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    })
  }
  const rawPage = Number(params.get('page') ?? 1)
  return {
    params,
    page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
    filter,
  }
}
