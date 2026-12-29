import type MarkdownIt from 'markdown-it'

let renderer: InstanceType<typeof MarkdownIt> | undefined

// Safe to insert as HTML: markup in the text is escaped and links cannot run scripts.
export async function renderMarkdown(text: string) {
  if (!renderer) {
    const { default: Markdown } = await import('markdown-it')
    // Images would load from other servers.
    renderer = new Markdown({ html: false, linkify: true }).disable('image')
    renderer.renderer.rules.link_open = (tokens, index, options, _, self) => {
      tokens[index]!.attrSet('target', '_blank')
      tokens[index]!.attrSet('rel', 'noopener noreferrer nofollow')
      return self.renderToken(tokens, index, options)
    }
  }
  return renderer.render(text)
}
