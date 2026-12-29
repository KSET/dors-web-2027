import { describe, expect, it } from 'vitest'
import { mailHtml } from '../../server/utils/mail-html'

describe('mailHtml', () => {
  const html = mailHtml({
    subject: 'Subject',
    intro: '<b>Tom & "Ana"</b>',
    link: { href: 'https://dors.test/page?a=1&b="2"', label: 'Open <it>' },
    outro: 'It\'s over',
    bannerUrl: 'https://dors.test/email-banner.jpg',
  })

  it('has the banner and the button', () => {
    expect(html).toContain('<img src="https://dors.test/email-banner.jpg"')
    expect(html).toMatch(/<a href="https:\/\/dors\.test\/page\?a=1&amp;b=&quot;2&quot;"[^>]*>Open &lt;it&gt;<\/a>/)
  })

  it('escapes the text', () => {
    expect(html).toContain('&lt;b&gt;Tom &amp; &quot;Ana&quot;&lt;/b&gt;')
    expect(html).toContain('It&#39;s over')
    expect(html).not.toContain('<b>')
  })
})
