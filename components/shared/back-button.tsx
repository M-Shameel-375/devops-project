import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
    onClick: () => void;
    label?: string;
}

export function BackButton({ onClick, label = "Back to sign in" }: BackButtonProps) {
    return (
        <button
            className="group mb-5 inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
            onClick={onClick}
            type="button"
        >
            <ArrowLeft className="transition-transform duration-200 group-hover:-translate-x-0.5" size={15} />
            {label}
        </button>
    );
}
