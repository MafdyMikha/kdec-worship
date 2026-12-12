import { Component } from 'react'

const MESSAGES = {
  en: {
    title: 'Something went wrong',
    body: 'This screen could not be displayed. Your saved data is safe. Try again, or reload the app.',
    retry: 'Try again',
    reload: 'Reload app',
  },
  ar: {
    title: 'حدث خطأ ما',
    body: 'تعذّر عرض هذه الشاشة. بياناتك المحفوظة آمنة. حاول مرة أخرى أو أعد تحميل التطبيق.',
    retry: 'حاول مرة أخرى',
    reload: 'إعادة تحميل التطبيق',
  },
}

const currentLanguage = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en')

// Last line of defence: an unexpected rendering error shows a bilingual,
// RTL-aware recovery screen instead of a blank page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled rendering error', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const lang = currentLanguage()
    const text = MESSAGES[lang]
    return (
      <main role="alert" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}
        className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 py-16">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-lg">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">{text.title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{text.body}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => this.setState({ error: null })}
              className="min-h-11 rounded-lg border border-slate-300 dark:border-slate-600 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
              {text.retry}
            </button>
            <button type="button" onClick={() => window.location.reload()}
              className="min-h-11 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">
              {text.reload}
            </button>
          </div>
        </section>
      </main>
    )
  }
}
