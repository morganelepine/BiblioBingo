import { useEffect, useState } from "react";
import { subscribeReviewPrompt } from "../../lib/reviewPrompt";
import { ReviewPromptModal } from "./ReviewPromptModal";

export function ReviewPromptHost() {
    const [visible, setVisible] = useState(false);

    useEffect(() => subscribeReviewPrompt(setVisible), []);

    return (
        <ReviewPromptModal
            visible={visible}
            onClose={() => setVisible(false)}
        />
    );
}
