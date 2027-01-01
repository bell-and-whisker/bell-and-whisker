export type HelpTopic = "load" | "save" | "install";

export function HelpPage({ topic }: { topic: HelpTopic }) {
  if (topic === "save") {
    return (
      <div>
        <h3>Saving your work</h3>
        <p>Bell and Whisker auto-saves the open workspace in this browser. For a file you can keep, use Save Project or Export CSV. Save Project stores the data and the analyses you ran, then Open Project recomputes those analyses from the saved data. There is no account and no upload.</p>
        <h3>Chromebook, with Google Drive in the Files app</h3>
        <p>Click Workspace &gt; Save Project, or Export CSV. In the Files window, click Google Drive, then My Drive, in the left sidebar. Create a STAT C1000 folder if you want one, name the file, and click Save. To reopen it later, click Workspace &gt; Open Project and pick the file from Google Drive.</p>
        <h3>Windows</h3>
        <p>Click Workspace &gt; Save Project, or Export CSV. In File Explorer, choose your Google Drive or OneDrive folder, or Documents, and click Save. If Chrome or Edge saves straight to Downloads, turn on “Ask where to save each file before downloading” in the browser settings, or move the file into Google Drive afterward.</p>
        <h3>Mac</h3>
        <p>Click Workspace &gt; Save Project, or Export CSV. In the Finder save sheet, select Google Drive if it is installed, iCloud Drive, or Documents, and click Save. If Safari or Chrome saves straight to Downloads, change the browser download setting so it asks where to save, or move the file afterward.</p>
        <h3>Shareable links</h3>
        <p>Copy Shareable Link puts a small table in the link after #state=. The data stays in the link and is not sent to a server. Do not put personal information in a shared table. Tables over 300 rows should be saved as a project file instead.</p>
      </div>
    );
  }
  if (topic === "install") {
    return (
      <div>
        <h3>Installing is optional</h3>
        <p>Nothing has to be installed. Open Bell and Whisker from a link in a current browser. There is no app store, account, or admin password, so it works on managed Chromebooks and school computers.</p>
        <p>To add it as an app with its own icon, and to use it offline after the first visit:</p>
        <ul>
          <li>Chromebook, Windows, or Mac, in Chrome or Edge: click the install icon at the right end of the address bar, or use the browser menu and choose Install Bell and Whisker.</li>
          <li>Mac, Safari 17 or later: choose File &gt; Add to Dock.</li>
          <li>iPhone or iPad, Safari: tap Share, then Add to Home Screen.</li>
          <li>Android, Chrome: tap Install app when prompted, or open the menu and choose Add to Home screen.</li>
        </ul>
        <p>When a new version is ready, the app shows a notice with a Reload button. If a school device blocks installing web apps, the browser tab works the same way.</p>
      </div>
    );
  }
  return (
    <div>
      <h3>Loading a data file</h3>
      <p>Use Workspace &gt; Import CSV, or the Import CSV button above the grid. The first row is treated as column names when it looks like a header. You can also paste a table into the grid.</p>
      <p>Course datasets open from Workspace &gt; Open Course Dataset. A saved project opens from Workspace &gt; Open Project.</p>
      <p>If a file will not load, check that it is a CSV or a Bell and Whisker project file, and that the columns are separated by commas or tabs.</p>
    </div>
  );
}
