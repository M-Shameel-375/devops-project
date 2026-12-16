interface AuthHeadingProps {
    title: string;
    description: string;
}

export function AuthHeading({ title, description }: AuthHeadingProps) {
    return (
        <div className="mb-6">
            <h1 className="font-heading text-[clamp(1.65rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.025em]">{title}</h1>
            <p className="mt-1.5 text-base leading-relaxed text-(--text-muted)">{description}</p>
        </div>
    );
}
