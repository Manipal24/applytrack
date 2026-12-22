# ApplyTrack job alerts

A public job index using employer Greenhouse, Lever, Ashby and SmartRecruiters feeds. No account or resume is required for job search and alerts. The linked application tracker has its own sign-in.

Open https://applytrack-resume-tools.springyreed512.chatgpt.site/radar.html or serve this directory over HTTPS. The GitHub Pages origin for this checkout is https://manipal24.github.io when Pages is enabled.

## How to use
Choose a role, location, level or company and enable notifications. Only future matches are eligible. The push service stores browser subscription details and filters for delivery. Stop alerts on the same device to unsubscribe. Save and hide feedback stays in browser storage. Save is a ranking preference, not an application. Confirm deadlines and eligibility on the original employer listing. No listings are submitted automatically.

## Maintenance
Add a line to boards.txt with the board type and company slug. Verify the board is public and permits this use. Run python monitor.py using Python 3.12. No API keys are needed. The job refresh workflow is scheduled every ten minutes. GitHub can queue or skip runs, and may pause scheduled workflows in inactive public repositories. The workflow needs repository contents write access. It publishes jobs.json and asks the hosted service to check that feed for opted-in users. No subscriber or resume data belongs in this repository.

The index stores short metadata, job links and a first-seen timestamp. Failed sources retain their last results with a warning. Amazon India is sampled up to 300 recent roles. SmartRecruiters is sampled up to 100 roles per board. Experience ranges come from title and description patterns. Training uses these heuristic labels for title-based Naive Bayes estimates. The ranking model uses logistic regression on local positive and negative feedback. Neither is a guarantee of fit.
