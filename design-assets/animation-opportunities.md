# TDB´B — actuallayout opportunities

Inspectedapps/web/src/app/page.tsx:4–8,MotionController andCSS.

| Seam | Frequency/purpose | Speed/function | Decision |
| --- | --- | --- | --- |
| Herotitle/intro |Firstvisit hierarchy/delight|600/500ms,0/60ms,12/8px+opacity|Accept overlap,CTAstatic |
| Photo |Firstvisitvisualcontext|Elegantload700ms/scale1.025;TDBobserver500msifoffscreen|Accept reducedopacityonly |
| Headinggroups |Once-onlydiscovery|12px/500ms,unobserve|Accept nochildstagger |
| Actionpress |Occasionalfeedback|.97/100press,160release|Accept retargettransition,keyboardexcluded |
| Directionsarrow |Occasionalfeedback|4px/180ms,finepointer|Accept reduce/touchstatic |
| Phone/hours/rating/address |Readfunctionaldata|Movinghinders|Reject counters/reveal |
| FAQ/anchors |Repeated/keyboard|Nativeclear|Reject animation |
| Loops/parallax/carousel/photohover |Repeateddecoration|No explanatorypurpose|Reject |

No gesture,conditionalview,dynamiclist,empty-state orbackendresponse exists. CSS/observerenough,noengine. Read-onlysweepreconciledwithmotionplan.
