// The blog reads on a plain, solid page: this layer covers the animated sea from the site layout.
export default function BlogLayout({ children }) {
    return (
        <>
            <div aria-hidden="true" className="fixed inset-0 -z-[9] bg-[rgb(var(--page))]" />
            {children}
        </>
    );
}
