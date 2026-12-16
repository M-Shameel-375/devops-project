import { MessagesView } from "@/modules/peer-to-peer/components/swap-room/messages-view";

export const metadata = { title: "Messages" };

/** The open chat comes from ?room= in the address, read by the view itself. */
export default function Page() {
  return <MessagesView />;
}
