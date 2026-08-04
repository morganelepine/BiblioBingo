import { useEffect, useState } from "react";
import { CelebrationState, subscribeCelebration } from "../../lib/celebration";
import { CelebrationModal } from "./CelebrationModal";

export function CelebrationHost() {
    const [state, setState] = useState<CelebrationState>(null);

    useEffect(() => subscribeCelebration(setState), []);

    return <CelebrationModal state={state} onClose={() => setState(null)} />;
}
