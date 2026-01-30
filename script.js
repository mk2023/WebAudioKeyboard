

document.addEventListener("DOMContentLoaded", function () {
    var audioCtx;
    let activeOscillators = {};
    let globalGain = null;
    const playButton = document.querySelector('button'); //promise that this variable wont change 
    
    playButton.addEventListener("click", () => {
        if(audioCtx==null){
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            globalGain = audioCtx.createGain(); //this will control the volume of all notes
            globalGain.gain.setValueAtTime(0.7, audioCtx.currentTime) //not necessary now because we added control_amplitude()
            globalGain.connect(audioCtx.destination); 
        } 
        else if(audioCtx.state === 'suspended'){
            audioCtx.resume();
        } 
        else if(audioCtx.state === 'running'){
            audioCtx.suspend();
        } 
    })

    const keyboardFrequencyMap = {
        '65': 261.625565300598634,  //A - C
        '87': 277.182630976872096, //W - C#
        '83': 293.664767917407560,  //S - D
        '69': 311.126983722080910, //E - D#
        '68': 329.627556912869929,  //D - E
        '70': 349.228231433003884,  //F - F
        '84': 369.994422711634398, //T - F#
        '71': 391.995435981749294,  //G - G
        '89': 415.304697579945138, //Y - G#
        '72': 440.000000000000000,  //H - A
        '85': 466.163761518089916, //U - A#
        '74': 493.883301256124111,  //J - B
        '75': 523.251130601197269,  //K - C
        '90': 523.251130601197269, //Z - C
        '88': 587.329535834815120,  //X - D
        '67': 659.255113825739859,  //C - E
        '86': 698.456462866007768,  //V - F
        '66': 783.990871963498588,  //B - G
        '78': 880.000000000000000,  //N - A
        '77': 987.766602512248223,  //M - B
    }
    const keyNoteMap = {
        '65': 'C', 
        '87': 'C#',
        '83': 'D', 
        '69': 'D#',
        '68': 'E',
        '70': 'F',
        '84': 'F#',
        '71': 'G',
        '89': 'G#',
        '72': 'A',
        '85': 'A#',
        '74': 'B',
        '75': 'C',
        '90': 'C',
        '88': 'D',
        '67': 'E',
        '86': 'F',
        '66': 'G',
        '78': 'A',
        '77': 'B'
      };

    window.addEventListener('keydown', keyDown, false);
    window.addEventListener('keyup', keyUp, false);
    

    function control_amplitude(){
        if(globalGain===null || audioCtx===undefined || audioCtx.state !=="running") return;

        const number_of_keys = Object.keys(activeOscillators).length;

        //if only one key is pressed, keep 0.7 amplitude. if not, calculate it
        let resulting_amp = 0.7;
        if(number_of_keys> 1){
            resulting_amp = 0.7/Math.sqrt(number_of_keys)
        }
        //slowly modify globalgain
        globalGain.gain.setTargetAtTime(resulting_amp, audioCtx.currentTime, 0.03);
    }

    function keyDown(event) {
        if(audioCtx===undefined || audioCtx.state !=="running") return;
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && !activeOscillators[key]) {
          playNote(key);
        }
    }
    
    function keyUp(event) {
        if(audioCtx==undefined) return;
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && activeOscillators[key]) {
            const anchor = audioCtx.currentTime
            const curr_sound = activeOscillators[key]
            curr_sound.gainNode.gain.cancelScheduledValues(anchor);
            
            let current;
            //getting current volume value
            if(curr_sound.gainNode.gain.value<0.0001){
                current = 0.0001;
            }
            else{
                current = curr_sound.gainNode.gain.value
            }
            
            //set the current volume to "current" so we know what value we are starting at
            curr_sound.gainNode.gain.setValueAtTime(current, anchor);//set the volume to current right now

            //fade out:
            curr_sound.gainNode.gain.exponentialRampToValueAtTime(0.0001, anchor + 0.06);
            
            //when oscillator finishes, run this:
            curr_sound.osc.onended = () =>{
                delete activeOscillators[key];
                control_amplitude();

                //update the UI:
                const number_of_keys = Object.keys(activeOscillators).length;
                if(number_of_keys==1){
                    document.getElementById("currentNote").textContent = keyNoteMap[Object.keys(activeOscillators)[0]];
                }
                else{
                    document.getElementById("currentNote").textContent = '';
                }
            };

            curr_sound.osc.stop(anchor + 0.06 + 0.02);
            
        }
    }   
    function playNote(key) {
        if(audioCtx==undefined || globalGain==null) return;

        const anchor = audioCtx.currentTime
        const gainNode = audioCtx.createGain();
        const osc = audioCtx.createOscillator();
        

        osc.frequency.setValueAtTime(keyboardFrequencyMap[key], anchor)
        let selectedwave = document.getElementById("waveform");
        osc.type = selectedwave.value //choose waveform

        osc.connect(gainNode)
        gainNode.connect(globalGain) //now, path is: osc --> per-note gainNode --> global gain node --> speaker
        
        //dont let note start at full volume
        gainNode.gain.setValueAtTime(0.001, anchor);
        
        //increasing volume slowly from 0.001 to 1.0
        gainNode.gain.exponentialRampToValueAtTime(1.0, anchor+0.005);
        //decaying sound to 0.5 
        gainNode.gain.exponentialRampToValueAtTime(0.5, anchor + 0.005 + 0.06)

        osc.start();
        activeOscillators[key] = {osc, gainNode};

        //show the note being played on the screen OR if multiple notes are played, write: HARMONY
        const number_of_keys = Object.keys(activeOscillators).length;
        if(number_of_keys>1){
            document.getElementById("currentNote").textContent = "HARMONY!";
        }
        else{
            document.getElementById("currentNote").textContent = keyNoteMap[key];
        }

        control_amplitude();
      }
});
