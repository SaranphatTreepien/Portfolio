// Used to fade content in as it scrolled into view. The site now shows everything at once on load,
// so this is a plain wrapper; callers keep passing delay / y, which are ignored.
// eslint-disable-next-line no-unused-vars
export default function Reveal({ as: Tag = "div", delay, y, className, children, ...rest }) {
    return (
        <Tag className={className} {...rest}>
            {children}
        </Tag>
    );
}
