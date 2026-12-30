# Put Chokepoint Watch online for free

GitHub Pages is the best fit. It is free for public repositories, and visitors can see the code as well as the page.

## Before you start

- Read the 11 judgments in the alert list and open their links. You should agree with each one, because the page presents them as reviewed.
- On GitHub, open Settings, then Emails, and turn on "Keep my email addresses private".
- Your username becomes part of the web address, so pick one you are happy to share.

## Steps

Use a computer for this part. It is needed only once.

1. Sign in at https://github.com, choose New repository, name it `chokepoint-watch`, set it to Public and create it. Keep the main branch named `main`.
2. Open the repository's Settings, then Pages. Under "Build and deployment", set the source to "GitHub Actions".
3. Go back to the Code tab and choose "uploading an existing file". Unzip the download, open the folder, and drag everything inside it into the browser. `index.html` must be at the top level. Choose Commit changes.
4. The `.github` folder is hidden on many computers, so add its one file by hand. Choose Add file, then Create new file. Type `.github/workflows/update.yml` as the name, paste in everything from `update-workflow.txt`, and commit.
5. Open the Actions tab. When the run has a green check, the page is at `https://YOUR-USERNAME.github.io/chokepoint-watch/`.

Anyone can open that address without an account. To link to one day, pick it on the page and copy the address, which then ends in something like `#bab-2023-12-24`.

## How it stays current

**News: automatic.** GitHub adds the missing days every morning and republishes the page. This is free for public repositories.

**Ship counts: about two minutes a week.** The IMF asks for permission before bulk automated downloads, so a person does this step.

1. Download the daily chokepoint CSV from https://portwatch.imf.org.
2. On your live page, go to "Try newer ship counts", open that file, then press "Save ship-counts.csv for the site owner".
3. On GitHub, choose Add file, then Upload files, pick `ship-counts.csv` and commit. The page updates itself a few minutes later.

**New alerts: when they appear.** They show as "Not reviewed" until you add a line to the `REVIEW` list in `app.js`.

If a run fails, GitHub normally emails you. GitHub also turns off scheduled runs after 60 days without activity in a repository. The daily data commits may count as activity, but GitHub's page doesn't say so. If the news date on the page stops moving, open the Actions tab, pick "Update and publish", and choose Enable workflow or Run workflow.

## To take it down

Open Settings, then Pages, and unpublish the site. To hide the code too, change the repository to Private. Copies that others made will remain.

## Limits

GitHub Pages has a soft limit of 100 GB of traffic a month, and it isn't meant for running a business. Details: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
